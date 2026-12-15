/**
 * rayfin-yonetim kiti — analiz asistanı çekirdeği: Gemini araç döngüsü, aylık bütçe + kişi başı günlük sınır,
 * ChatLogs denetim/maliyet kaydı. Elle değiştirme (kit.py kontrol). Uygulamaya özgü olan yalnız araçlar ve sistem
 * talimatıdır (src/asistan/araclar.ts). Model ve fiyat burada sabittir: bütün uygulamalar aynı modeli kullanır.
 * Kayıttaki e-posta istemciden değil doğrulanmış token'dan gelmelidir (function_app kit bloğu dogrulanmisEposta verir).
 */
import sql from 'mssql';

import { sqlPool } from './sql.js';

export { sqlPool };

// ------------------------------------------------------------------ ayarlar

/** Google'ın "en zeki Flash" modeli (aistudio.google.com/docs/pricing, 2026-12-09). Mail asistanıyla aynı. */
export const MODEL = 'gemini-3.8-flash';
/**
 * Düşünme düzeyi (low | medium | high). Modelin varsayılanı medium. Hız/doğruluk ölçümü: scripts/asistan_dogruluk.mjs
 * (DUSUNME=low ile). Değer ölçüme göre seçilir; ölçmeden değiştirme.
 * 2026-12-14 ölçüm (20'şer soru): medium gensek 20/20 9,3 sn, derslik 20/20 10,9 sn; low gensek 20/20 5,5 sn, derslik 20/20
 * 5,9 sn, ~%20 daha ucuz. low ilk denemede bir toplamı kendisi hesapladı; "toplamı araçtan al" kuralı eklenince düzeldi.
 */
export type Dusunme = 'low' | 'medium' | 'high';
export const DUSUNME: Dusunme = 'low';
/** USD / 1M token. 2027-01-01'den itibaren input 1.50, output 7.50. Önbellek fiyatı sayfada yok: girdi fiyatının %10'u varsayıldı. */
export function prices(now: Date) {
  const after = now >= new Date('2027-01-01T00:00:00Z');
  const input = after ? 1.5 : 0.75;
  return { input, cached: input * 0.1, output: after ? 7.5 : 3.75 };
}
export function costUsd(u: Usage, now = new Date()) {
  const p = prices(now);
  return ((u.prompt - u.cached) * p.input + u.cached * p.cached + (u.output + u.thinking) * p.output) / 1e6;
}

const MAX_TURNS = 12; // aynı oturumdan modele verilen en fazla geçmiş tur
export const MAX_QUESTION = 1000;
const MAX_HISTORY_TEXT = 2000;
const MAX_TOOL_ROUNDS = 6;
/** Bir araç sonucunun modele giden en büyük boyutu (karakter); aşan sonuç kısaltılır. */
const MAX_TOOL_RESULT = 24_000;
/** Varsayılanlar; Yönetim ekranındaki AppSettings tablosu bunları geçersiz kılar. */
export const DEFAULT_DAILY_LIMIT = 50;
export const DEFAULT_MONTHLY_BUDGET_USD = 1;
/** Kullanıcıya gösterilen tek hata metni; teknik ayrıntı yalnız ChatLogs.error'a yazılır. */
export const USER_SORRY = 'Şu an bir sorunla karşılaştık, ekibimiz ilgileniyor. Lütfen biraz sonra tekrar deneyin.';

// ------------------------------------------------------------------ SQL (uygulamanın kendi Fabric SQL veritabanı)

/** Ayarları SQL'den oku (uygulama kimliği). Bozuk/eksik değerde varsayılan. */
export async function readSettings(pool: sql.ConnectionPool) {
  const r = await pool.request().query(`SELECT name, value FROM dbo.AppSettings`);
  const m = new Map<string, string>((r.recordset as { name: string; value: string }[]).map((x) => [x.name, x.value]));
  const num = (k: string, d: number, min: number, max: number) => {
    const v = Number(m.get(k));
    return Number.isFinite(v) && v >= min && v <= max ? v : d;
  };
  return {
    dailyLimit: Math.round(num('daily_limit', DEFAULT_DAILY_LIMIT, 1, 10000)),
    monthlyBudgetUsd: num('monthly_budget_usd', DEFAULT_MONTHLY_BUDGET_USD, 0, 100000),
  };
}

export interface LogRow {
  userId: string;
  email: string;
  sessionId: string;
  turn: number;
  question: string;
  answer: string;
  /** Soru sırasında panodaki bağlam (sayfa, dönem…), JSON. */
  filters: string;
  model: string;
  prompt: number;
  cached: number;
  output: number;
  thinking: number;
  total: number;
  costMicro: number;
  tools: number;
  latency: number;
  status: string;
  error: string;
}

export async function writeLog(pool: sql.ConnectionPool, r: LogRow) {
  await pool
    .request()
    .input('askedAt', sql.DateTimeOffset, new Date())
    .input('user_id', sql.NVarChar(128), r.userId.slice(0, 128))
    .input('email', sql.NVarChar(256), r.email.slice(0, 256))
    .input('session_id', sql.NVarChar(64), r.sessionId.slice(0, 64))
    .input('turn', sql.Int, r.turn)
    .input('question', sql.NVarChar(4000), r.question.slice(0, 4000))
    .input('answer', sql.NVarChar(sql.MAX), r.answer)
    .input('filters', sql.NVarChar(2000), r.filters.slice(0, 2000))
    .input('model', sql.NVarChar(64), r.model)
    .input('prompt_tokens', sql.Int, r.prompt)
    .input('cached_tokens', sql.Int, r.cached)
    .input('output_tokens', sql.Int, r.output)
    .input('thinking_tokens', sql.Int, r.thinking)
    .input('total_tokens', sql.Int, r.total)
    .input('cost_micro_usd', sql.Int, r.costMicro)
    .input('tool_calls', sql.Int, r.tools)
    .input('latency_ms', sql.Int, r.latency)
    .input('status', sql.NVarChar(16), r.status)
    .input('error', sql.NVarChar(1000), r.error.slice(0, 1000))
    .query(`INSERT INTO dbo.ChatLogs (id, askedAt, user_id, email, session_id, turn, question, answer, filters, model,
      prompt_tokens, cached_tokens, output_tokens, thinking_tokens, total_tokens, cost_micro_usd, tool_calls, latency_ms, status, error)
      VALUES (NEWID(), @askedAt, @user_id, @email, @session_id, @turn, @question, @answer, @filters, @model,
      @prompt_tokens, @cached_tokens, @output_tokens, @thinking_tokens, @total_tokens, @cost_micro_usd, @tool_calls, @latency_ms, @status, @error)`);
}

// ------------------------------------------------------------------ Gemini

export interface Part {
  text?: string;
  functionCall?: { name: string; args?: Record<string, unknown> };
  functionResponse?: { name: string; response: unknown };
  thought?: boolean;
  thoughtSignature?: string;
}
export interface Content {
  role: 'user' | 'model';
  parts: Part[];
}
interface UsageMeta {
  promptTokenCount?: number;
  cachedContentTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
  totalTokenCount?: number;
}
export interface Usage {
  prompt: number;
  cached: number;
  output: number;
  thinking: number;
  total: number;
}

/** Panoya özgü kısım: sistem talimatı, araç tanımları, araçların kendisi ve panelde gösterilen adım metni. */
export interface Analyst {
  system: string;
  declarations: unknown[];
  tools: Record<string, (args: never) => unknown>;
  stepText: (name: string, args: Record<string, unknown>) => string;
}

/** noTools: son turda araç çağrısı kapatılır, model elindeki sonuçlarla yanıt yazmak zorunda kalır. */
async function gemini(apiKey: string, a: Analyst, contents: Content[], model: string, noTools = false, dusunme: Dusunme = DUSUNME) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: a.system }] },
      contents,
      tools: [{ functionDeclarations: a.declarations }],
      ...(noTools ? { toolConfig: { functionCallingConfig: { mode: 'NONE' } } } : {}),
      generationConfig: { temperature: 0.3, maxOutputTokens: 4096, thinkingConfig: { thinkingLevel: dusunme } },
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Gemini ${res.status}: ${t.slice(0, 300)}`);
  }
  return (await res.json()) as { candidates?: { content?: Content; finishReason?: string }[]; usageMetadata?: UsageMeta };
}

/** Kullanıcı metnini etiketle; içindeki etiket benzerlerini boz (etiketten kaçış olmasın). */
export function wrapQuestion(q: string): string {
  return `<soru>\n${q.replace(/<\/?\s*soru\s*>/gi, '')}\n</soru>`;
}

/** Araç sonucunu modele gidecek boyuta indir (çok büyük liste bütçeyi şişirmesin). */
export function clampResult(v: unknown): unknown {
  const s = JSON.stringify(v);
  if (s === undefined || s.length <= MAX_TOOL_RESULT) return v;
  return { kisaltildi: true, not: 'Sonuç çok büyüktü; daha dar bir filtre ya da limit ile tekrar sor.', ilk_kisim: s.slice(0, MAX_TOOL_RESULT) };
}

/** Araçlı Gemini döngüsü. Canlı fonksiyon ve yerel doğruluk betiği aynı kodu kullanır. */
export async function runAnalyst(apiKey: string, a: Analyst, contents: Content[], model: string, dusunme: Dusunme = DUSUNME) {
  const usage: Usage = { prompt: 0, cached: 0, output: 0, thinking: 0, total: 0 };
  const steps: string[] = [];
  let toolCalls = 0;
  let answer = '';
  let status = 'ok';
  let error = '';
  try {
    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      const r = await gemini(apiKey, a, contents, model, round === MAX_TOOL_ROUNDS, dusunme);
      const u = r.usageMetadata ?? {};
      usage.prompt += u.promptTokenCount ?? 0;
      usage.cached += u.cachedContentTokenCount ?? 0;
      usage.output += u.candidatesTokenCount ?? 0;
      usage.thinking += u.thoughtsTokenCount ?? 0;
      usage.total += u.totalTokenCount ?? 0;
      const content = r.candidates?.[0]?.content;
      if (!content?.parts?.length) throw new Error(`Boş yanıt (${r.candidates?.[0]?.finishReason ?? 'bilinmiyor'})`);
      const calls = content.parts.filter((p) => p.functionCall);
      if (calls.length === 0 || round === MAX_TOOL_ROUNDS) {
        answer = content.parts
          .filter((p) => p.text && !p.thought)
          .map((p) => p.text)
          .join('')
          .trim();
        break;
      }
      contents.push({ role: 'model', parts: content.parts }); // thoughtSignature dahil aynen geri gönderilir
      const responses: Part[] = calls.map((p) => {
        toolCalls++;
        const name = p.functionCall!.name;
        const args = p.functionCall!.args ?? {};
        steps.push(a.stepText(name, args));
        let response: unknown;
        try {
          const fn = Object.prototype.hasOwnProperty.call(a.tools, name) ? (a.tools[name] as (x: unknown) => unknown) : undefined;
          response = fn ? { sonuc: clampResult(fn(args)) } : { hata: 'Bilinmeyen araç' };
        } catch (e) {
          response = { hata: e instanceof Error ? e.message : String(e) };
        }
        return { functionResponse: { name, response } };
      });
      contents.push({ role: 'user', parts: responses });
    }
    if (!answer) answer = 'Bu soruya yanıt üretilemedi. Soruyu farklı ifade etmeyi deneyin.';
  } catch (e) {
    status = 'error';
    error = e instanceof Error ? e.message : String(e);
    answer = USER_SORRY;
    console.error('askAnalyst', error);
  }
  return { usage, steps, toolCalls, answer, status, error };
}

// ------------------------------------------------------------------ bir soruyu baştan sona işle

export interface AnalystAnswer {
  answer: string;
  status: string;
  error: string;
  latencyMs: number;
  steps: string[];
  model: string;
  promptTokens: number;
  cachedTokens: number;
  outputTokens: number;
  thinkingTokens: number;
  totalTokens: number;
  costUsd: number;
  toolCalls: number;
}

export interface AskInput {
  question: string;
  /** Panodaki bağlam; istemciden gelir, çağıran taraf önceden temizlemiş olmalı. */
  context: Record<string, unknown>;
  sessionId: string;
  email: string;
  /** Doğrulanmış kimlik (ctx.user.id). */
  userId: string;
  apiKey: string;
  pool: sql.ConnectionPool;
  /** Araçları kurar; veri gerekiyorsa burada yüklenir (yalnız bütçe/sınır geçilince çağrılır). */
  analyst: () => Promise<Analyst>;
}

const empty = (t0: number, answer: string, status: string): AnalystAnswer => ({
  answer, status, error: '', latencyMs: Date.now() - t0, steps: [], model: MODEL,
  promptTokens: 0, cachedTokens: 0, outputTokens: 0, thinkingTokens: 0, totalTokens: 0, costUsd: 0, toolCalls: 0,
});

export async function answerQuestion(inp: AskInput): Promise<AnalystAnswer> {
  const t0 = Date.now();
  const { pool } = inp;
  const q = String(inp.question ?? '').trim().slice(0, MAX_QUESTION);
  if (!q) throw new Error('Soru boş.');
  const email = String(inp.email ?? '');
  const sid = String(inp.sessionId ?? '').slice(0, 64);
  const ctxJson = JSON.stringify(inp.context);
  const settings = await readSettings(pool);
  const stats = await pool
    .request()
    .input('u', sql.NVarChar(128), inp.userId)
    .query(`SELECT
      (SELECT COUNT(*) FROM dbo.ChatLogs WHERE user_id = @u AND askedAt >= CAST(SYSUTCDATETIME() AS date) AND status = 'ok') AS today,
      (SELECT COALESCE(SUM(CAST(cost_micro_usd AS bigint)), 0) FROM dbo.ChatLogs
         WHERE askedAt >= DATEFROMPARTS(YEAR(SYSUTCDATETIME()), MONTH(SYSUTCDATETIME()), 1)) AS month_micro`);
  const todayCount = Number(stats.recordset[0]?.today ?? 0);
  const monthUsd = Number(stats.recordset[0]?.month_micro ?? 0) / 1e6;
  const blocked =
    monthUsd >= settings.monthlyBudgetUsd
      ? { status: 'budget', msg: USER_SORRY, err: `Aylık bütçe doldu: ${monthUsd.toFixed(4)} / ${settings.monthlyBudgetUsd} USD` }
      : todayCount >= settings.dailyLimit
        ? {
            status: 'limit',
            msg: `Bugün için soru sınırına (${settings.dailyLimit}) ulaştınız. Yarın tekrar deneyebilirsiniz.`,
            err: `Günlük sınır (${settings.dailyLimit})`,
          }
        : null;
  const base = { userId: inp.userId, email, sessionId: sid, question: q, filters: ctxJson, model: MODEL };
  if (blocked) {
    await writeLog(pool, { ...base, turn: 0, answer: '', prompt: 0, cached: 0, output: 0, thinking: 0, total: 0, costMicro: 0, tools: 0, latency: Date.now() - t0, status: blocked.status, error: blocked.err });
    return empty(t0, blocked.msg, blocked.status);
  }

  let analyst: Analyst;
  try {
    analyst = await inp.analyst();
  } catch (e) {
    const err = `Veri yüklenemedi: ${e instanceof Error ? e.message : String(e)}`;
    await writeLog(pool, { ...base, turn: 0, answer: USER_SORRY, prompt: 0, cached: 0, output: 0, thinking: 0, total: 0, costMicro: 0, tools: 0, latency: Date.now() - t0, status: 'error', error: err });
    return { ...empty(t0, USER_SORRY, 'error'), error: err.slice(0, 500) };
  }

  // Geçmiş istemciden alınmaz (sahte "asistan" mesajı eklenemesin): aynı kullanıcı + oturumun kayıtlı turları.
  const contents: Content[] = [];
  if (sid) {
    const past = await pool
      .request()
      .input('u', sql.NVarChar(128), inp.userId)
      .input('s', sql.NVarChar(64), sid)
      .input('n', sql.Int, MAX_TURNS)
      .query(`SELECT TOP (@n) question, answer FROM dbo.ChatLogs
              WHERE user_id = @u AND session_id = @s AND status = 'ok' ORDER BY askedAt DESC`);
    for (const r of (past.recordset as { question: string; answer: string }[]).reverse()) {
      contents.push({ role: 'user', parts: [{ text: wrapQuestion(String(r.question ?? '').slice(0, MAX_QUESTION)) }] });
      contents.push({ role: 'model', parts: [{ text: String(r.answer ?? '').slice(0, MAX_HISTORY_TEXT) }] });
    }
  }
  const hasCtx = Object.keys(inp.context).length > 0;
  contents.push({ role: 'user', parts: [{ text: wrapQuestion(q) + (hasCtx ? `\n[Panoda açık olan: ${ctxJson}]` : '') }] });
  const turnNo = Math.floor((contents.length - 1) / 2) + 1;

  const { usage, steps, toolCalls, answer, status, error } = await runAnalyst(inp.apiKey, analyst, contents, MODEL);
  const cost = costUsd(usage);

  // Denetim/maliyet kaydı — uygulama kimliğiyle, istemciden bağımsız. Kayıt yazılamazsa yanıt verilmez.
  await writeLog(pool, {
    ...base, turn: turnNo, answer,
    prompt: usage.prompt, cached: usage.cached, output: usage.output, thinking: usage.thinking, total: usage.total,
    costMicro: Math.round(cost * 1e6), tools: toolCalls, latency: Date.now() - t0, status, error,
  });
  return {
    answer,
    status,
    error: error.slice(0, 500),
    latencyMs: Date.now() - t0,
    steps,
    model: MODEL,
    promptTokens: usage.prompt,
    cachedTokens: usage.cached,
    outputTokens: usage.output,
    thinkingTokens: usage.thinking,
    totalTokens: usage.total,
    costUsd: Number(cost.toFixed(6)),
    toolCalls,
  };
}

/** Bağlam nesnesini yalnız izinli anahtarlar ve kısa düz metinlere indir. */
export function cleanContext(raw: unknown, allowed: Record<string, (v: string) => boolean>): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, ok] of Object.entries(allowed)) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === 'string' && v.length <= 40 && ok(v)) out[k] = v;
  }
  return out;
}

/** Bütçe dolunca kayıt varken bile istemciye hata ayrıntısı dönmesin. */
export function publicAnswer(a: AnalystAnswer): AnalystAnswer {
  return { ...a, error: '' };
}
