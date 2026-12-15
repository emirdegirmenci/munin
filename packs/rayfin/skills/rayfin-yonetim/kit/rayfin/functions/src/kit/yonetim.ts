/**
 * rayfin-yonetim kiti — yönetim paneli ve kullanım kaydı fonksiyonlarının gövdeleri.
 * function_app.ts'teki kit bloğu (kit.py ekler) bunları çağırır. Elle değiştirme; kit.py kontrol farkı yakalar.
 *
 * Bütün SQL parametrelidir ve uygulama kimliğiyle çalışır (entity politikalarını atlar); bu yüzden her yönetim
 * işinde önce yetkiDurumu ile sunucuda karar verilir. Tablolar istemciye kapalıdır (rayfin/data/kit*.ts).
 */
import {
  alanAdi,
  ayarDogrula,
  dogrulanmisEposta,
  epostaNormal,
  girisGerekli,
  kisalt,
  olaylariTemizle,
  sahipListesi,
  sinirla,
  yetkiKarari,
  YetkiHatasi,
  type KitKimlikCtx,
  type YetkiDurumu,
} from './cekirdekYetki.js';

/** mssql ConnectionPool'un kitin kullandığı kadarı (testte sahtesi verilir). */
export interface KitHavuz {
  request(): KitIstek;
}
export interface KitIstek {
  input(ad: string, deger: unknown): KitIstek;
  query(sql: string): Promise<{ recordset?: Record<string, unknown>[] }>;
}

async function satirlar(h: KitHavuz, sql: string, p: Record<string, unknown> = {}) {
  let r = h.request();
  for (const [k, v] of Object.entries(p)) r = r.input(k, v);
  return (await r.query(sql)).recordset ?? [];
}

const DENETIM_SQL = `INSERT INTO dbo.AdminAudits (id, at, actor, action, target, old_value, new_value)
     VALUES (NEWID(), SYSUTCDATETIME(), @actor, @action, @target, @old, @new)`;

interface Denetim {
  actor: string;
  action: string;
  target: string;
  eski: string;
  yeni: string;
}

const denetimParam = (d: Denetim) => ({
  actor: d.actor.slice(0, 256),
  action: d.action.slice(0, 32),
  target: d.target.slice(0, 256),
  old: d.eski.slice(0, 512),
  new: d.yeni.slice(0, 512),
});

/** Yazma ve denetim kaydı TEK transaction'da: biri yazılamazsa ikisi de geri alınır (kayıtsız değişiklik olmaz). */
async function denetimliYaz(h: KitHavuz, yazSql: string, p: Record<string, unknown>, d: Denetim) {
  await satirlar(h, `SET XACT_ABORT ON; BEGIN TRAN; ${yazSql}; ${DENETIM_SQL}; COMMIT TRAN;`, { ...p, ...denetimParam(d) });
}

/** Yetkisiz yazma denemesi de denetime düşer ("kim denedi?"); bu kayıt yazılamazsa asıl ret yine döner. */
async function reddiKaydet<T>(ctx: KitKimlikCtx, h: KitHavuz, action: string, target: unknown, is: () => Promise<T>): Promise<T> {
  try {
    return await is();
  } catch (e) {
    if (e instanceof YetkiHatasi && e.kod === 403) {
      try {
        await satirlar(h, DENETIM_SQL, denetimParam({ actor: dogrulanmisEposta(ctx) ?? '(doğrulanamadı)', action: `red_${action}`.slice(0, 32), target: String(target ?? ''), eski: '', yeni: e.message }));
      } catch {
        /* ret kaydı yazılamadı; ret yine geçerli */
      }
    }
    throw e;
  }
}

/** Sunucu kararı: doğrulanmış e-posta + secret'taki sahipler + AdminUsers. Girişsiz 401. */
export async function yetkiDurumu(ctx: KitKimlikCtx, h: KitHavuz): Promise<YetkiDurumu> {
  girisGerekli(ctx);
  const email = dogrulanmisEposta(ctx);
  if (!email) return yetkiKarari(null, new Set(), false);
  const sahipler = sahipListesi(ctx);
  if (sahipler.has(email)) return yetkiKarari(email, sahipler, false);
  const r = await satirlar(h, `SELECT TOP 1 1 AS v FROM dbo.AdminUsers WHERE email = @e AND status = 'aktif'`, { e: email });
  return yetkiKarari(email, sahipler, r.length > 0);
}

async function yoneticiGerekli(ctx: KitKimlikCtx, h: KitHavuz) {
  const d = await yetkiDurumu(ctx, h);
  if (!d.yonetici) throw new YetkiHatasi('Yetkiniz yok', 403);
  return d;
}

async function sahipGerekli(ctx: KitKimlikCtx, h: KitHavuz) {
  const d = await yetkiDurumu(ctx, h);
  if (!d.sahip) throw new YetkiHatasi('Bu işlem yalnız uygulama sahiplerine açık', 403);
  return d;
}

// ------------------------------------------------------------------ kullanım kaydı (her giriş yapan)

export interface KullanimGirdi {
  events: unknown;
  sessionId: unknown;
  screenW: unknown;
  browser: unknown;
}

/** Kullanım olaylarını yazar. Kim: ctx.user.id + doğrulanmış e-posta (istemcinin söylediği değil). */
export async function kullanimKaydet(ctx: KitKimlikCtx, h: KitHavuz, g: KullanimGirdi): Promise<number> {
  const uid = girisGerekli(ctx);
  const list = olaylariTemizle(g.events);
  if (!list.length) return 0;
  const email = dogrulanmisEposta(ctx) ?? '';
  for (const e of list) {
    await satirlar(
      h,
      `INSERT INTO dbo.UsageEvents (id, at, user_id, email, session_id, kind, page, detail, screen_w, browser)
       VALUES (NEWID(), @at, @uid, @email, @sid, @kind, @page, @detail, @w, @b)`,
      {
        at: e.at,
        uid: uid.slice(0, 128),
        email,
        sid: kisalt(g.sessionId, 64),
        kind: e.kind,
        page: e.page,
        detail: e.detail,
        w: sinirla(g.screenW, 0, 20000),
        b: kisalt(g.browser, 64),
      },
    );
  }
  return list.length;
}

// ------------------------------------------------------------------ panel

export interface YonetimVerisi {
  durum: YetkiDurumu;
  gun: number;
  ayarlar: Record<string, string>;
  sahipSayisi: number;
  yoneticiler: { email: string; status: string; added_by: string; added_at: string; changed_by: string; changed_at: string }[];
  sayfalar: { page: string; goruntuleme: number; kisi: number; son: string }[];
  kisiler: { email: string; user_id: string; oturum: number; goruntuleme: number; filtre: number; son: string; sayfalar: string }[];
  gunluk: { gun: string; kisi: number; oturum: number; goruntuleme: number }[];
  sonOlaylar: { at: string; email: string; kind: string; page: string; detail: string }[];
  sorular: Record<string, unknown>[];
  denetim: { at: string; actor: string; action: string; target: string; old_value: string; new_value: string }[];
}

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? ''));
const sayi = (v: unknown) => Number(v) || 0;

/** Yönetim panelinin tüm verisi; yalnız yöneticiler. ChatLogs tablosu yoksa (asistansız uygulama) sorular boş döner. */
export async function yonetimVerisi(ctx: KitKimlikCtx, h: KitHavuz, gunGirdi: unknown): Promise<YonetimVerisi> {
  const durum = await yoneticiGerekli(ctx, h);
  const gun = sinirla(gunGirdi, 1, 365) || 30;
  const p = { gun };
  const ayarRows = await satirlar(h, `SELECT name, value FROM dbo.AppSettings`);
  const yon = await satirlar(
    h,
    `SELECT email, status, added_by, added_at, changed_by, changed_at FROM dbo.AdminUsers ORDER BY status, email`,
  );
  const sayfalar = await satirlar(
    h,
    `SELECT page, COUNT(*) AS goruntuleme, COUNT(DISTINCT user_id) AS kisi, MAX(at) AS son
       FROM dbo.UsageEvents WHERE kind = 'page_view' AND at >= DATEADD(day, -@gun, SYSUTCDATETIME())
      GROUP BY page ORDER BY goruntuleme DESC`,
    p,
  );
  const kisiler = await satirlar(
    h,
    `SELECT user_id, MAX(email) AS email, COUNT(DISTINCT session_id) AS oturum,
            SUM(CASE WHEN kind = 'page_view' THEN 1 ELSE 0 END) AS goruntuleme,
            SUM(CASE WHEN kind = 'filter' THEN 1 ELSE 0 END) AS filtre, MAX(at) AS son
       FROM dbo.UsageEvents WHERE at >= DATEADD(day, -@gun, SYSUTCDATETIME())
      GROUP BY user_id ORDER BY goruntuleme DESC`,
    p,
  );
  const kisiSayfa = await satirlar(
    h,
    `SELECT user_id, page, COUNT(*) AS n FROM dbo.UsageEvents
      WHERE kind = 'page_view' AND at >= DATEADD(day, -@gun, SYSUTCDATETIME()) GROUP BY user_id, page`,
    p,
  );
  const ks = new Map<string, { page: string; n: number }[]>();
  for (const r of kisiSayfa) {
    const k = String(r.user_id);
    if (!ks.has(k)) ks.set(k, []);
    ks.get(k)!.push({ page: String(r.page), n: sayi(r.n) });
  }
  const gunluk = await satirlar(
    h,
    `SELECT CONVERT(varchar(10), CAST(at AS date), 23) AS gun, COUNT(DISTINCT user_id) AS kisi,
            COUNT(DISTINCT session_id) AS oturum, SUM(CASE WHEN kind = 'page_view' THEN 1 ELSE 0 END) AS goruntuleme
       FROM dbo.UsageEvents WHERE at >= DATEADD(day, -@gun, SYSUTCDATETIME())
      GROUP BY CAST(at AS date) ORDER BY gun`,
    p,
  );
  const son = await satirlar(
    h,
    `SELECT TOP 300 at, email, kind, page, detail FROM dbo.UsageEvents ORDER BY at DESC`,
  );
  let sorular: Record<string, unknown>[] = [];
  try {
    sorular = await satirlar(
      h,
      `SELECT TOP 3000 askedAt, user_id, email, question, answer, filters, prompt_tokens, cached_tokens, output_tokens,
              thinking_tokens, total_tokens, cost_micro_usd, tool_calls, latency_ms, status, error
         FROM dbo.ChatLogs ORDER BY askedAt DESC`,
    );
  } catch (e) {
    // Yalnız asistansız uygulamada tablo hiç yoksa boş; başka her hata (yetki, zaman aşımı) panele hata olarak gider.
    if (!/Invalid object name '?dbo\.ChatLogs'?/i.test(e instanceof Error ? e.message : String(e))) throw e;
    sorular = [];
  }
  const den = await satirlar(
    h,
    `SELECT TOP 200 at, actor, action, target, old_value, new_value FROM dbo.AdminAudits ORDER BY at DESC`,
  );
  return {
    durum,
    gun,
    ayarlar: Object.fromEntries(ayarRows.map((r) => [String(r.name), String(r.value)])),
    sahipSayisi: sahipListesi(ctx).size,
    yoneticiler: yon.map((r) => ({
      email: String(r.email),
      status: String(r.status),
      added_by: String(r.added_by ?? ''),
      added_at: iso(r.added_at),
      changed_by: String(r.changed_by ?? ''),
      changed_at: iso(r.changed_at),
    })),
    sayfalar: sayfalar.map((r) => ({ page: String(r.page), goruntuleme: sayi(r.goruntuleme), kisi: sayi(r.kisi), son: iso(r.son) })),
    kisiler: kisiler.map((r) => ({
      user_id: String(r.user_id),
      email: String(r.email ?? ''),
      oturum: sayi(r.oturum),
      goruntuleme: sayi(r.goruntuleme),
      filtre: sayi(r.filtre),
      son: iso(r.son),
      sayfalar: (ks.get(String(r.user_id)) ?? [])
        .sort((a, b) => b.n - a.n)
        .map((x) => `${x.page} ${x.n}`)
        .join(' · '),
    })),
    gunluk: gunluk.map((r) => ({ gun: String(r.gun), kisi: sayi(r.kisi), oturum: sayi(r.oturum), goruntuleme: sayi(r.goruntuleme) })),
    sonOlaylar: son.map((r) => ({ at: iso(r.at), email: String(r.email ?? ''), kind: String(r.kind), page: String(r.page), detail: String(r.detail) })),
    sorular: sorular.map((r) => ({ ...r, askedAt: iso(r.askedAt) })),
    denetim: den.map((r) => ({
      at: iso(r.at),
      actor: String(r.actor),
      action: String(r.action),
      target: String(r.target),
      old_value: String(r.old_value ?? ''),
      new_value: String(r.new_value ?? ''),
    })),
  };
}

/** Bütçe / günlük sınır ayarı; yalnız yöneticiler. Eski ve yeni değer denetim kaydına yazılır. */
export async function ayarKaydet(ctx: KitKimlikCtx, h: KitHavuz, adGirdi: unknown, degerGirdi: unknown): Promise<string> {
  const d = await reddiKaydet(ctx, h, 'ayar', adGirdi, () => yoneticiGerekli(ctx, h));
  const { ad, deger } = ayarDogrula(adGirdi, degerGirdi);
  const eski = await satirlar(h, `SELECT TOP 1 value FROM dbo.AppSettings WHERE name = @n`, { n: ad });
  const yaz = eski.length
    ? `UPDATE dbo.AppSettings SET value = @v, updatedAt = SYSUTCDATETIME(), updated_by = @u WHERE name = @n`
    : `INSERT INTO dbo.AppSettings (id, name, value, updatedAt, updated_by) VALUES (NEWID(), @n, @v, SYSUTCDATETIME(), @u)`;
  await denetimliYaz(h, yaz, { n: ad, v: deger, u: d.email }, { actor: d.email, action: 'ayar', target: ad, eski: eski.length ? String(eski[0].value) : '', yeni: deger });
  return deger;
}

/** Yönetici ekler; yalnız sahipler. Eklenen e-posta sahibin alan adında olmalı (kurumun kendi alan adı). */
export async function yoneticiEkle(ctx: KitKimlikCtx, h: KitHavuz, epostaGirdi: unknown): Promise<string> {
  const d = await reddiKaydet(ctx, h, 'yonetici_ekle', epostaGirdi, () => sahipGerekli(ctx, h));
  const e = epostaNormal(epostaGirdi);
  if (!e) throw new Error('Geçerli bir e-posta girin');
  if (alanAdi(e) !== alanAdi(d.email)) throw new YetkiHatasi(`Yalnız @${alanAdi(d.email)} hesapları eklenebilir`, 403);
  const var_ = await satirlar(h, `SELECT TOP 1 status FROM dbo.AdminUsers WHERE email = @e`, { e });
  const yaz = var_.length
    ? `UPDATE dbo.AdminUsers SET status = 'aktif', changed_by = @u, changed_at = SYSUTCDATETIME() WHERE email = @e`
    : `INSERT INTO dbo.AdminUsers (id, email, status, added_by, added_at, changed_by, changed_at)
       SELECT NEWID(), @e, 'aktif', @u, SYSUTCDATETIME(), @u, SYSUTCDATETIME()
        WHERE NOT EXISTS (SELECT 1 FROM dbo.AdminUsers WITH (UPDLOCK, HOLDLOCK) WHERE email = @e)`;
  await denetimliYaz(h, yaz, { e, u: d.email }, { actor: d.email, action: 'yonetici_ekle', target: e, eski: var_.length ? String(var_[0].status) : '', yeni: 'aktif' });
  return e;
}

/** Yöneticiyi kaldırır (kayıt silinmez, durumu 'kaldirildi' olur); yalnız sahipler. Sahipler secret'tan gelir, buradan kaldırılamaz. */
export async function yoneticiKaldir(ctx: KitKimlikCtx, h: KitHavuz, epostaGirdi: unknown): Promise<string> {
  const d = await reddiKaydet(ctx, h, 'yonetici_kaldir', epostaGirdi, () => sahipGerekli(ctx, h));
  const e = epostaNormal(epostaGirdi);
  if (!e) throw new Error('Geçerli bir e-posta girin');
  const var_ = await satirlar(h, `SELECT TOP 1 status FROM dbo.AdminUsers WHERE email = @e`, { e });
  if (!var_.length) throw new Error('Bu kişi yönetici listesinde yok');
  await denetimliYaz(
    h,
    `UPDATE dbo.AdminUsers SET status = 'kaldirildi', changed_by = @u, changed_at = SYSUTCDATETIME() WHERE email = @e`,
    { e, u: d.email },
    { actor: d.email, action: 'yonetici_kaldir', target: e, eski: String(var_[0].status), yeni: 'kaldirildi' },
  );
  return e;
}

/** Kullanıcıya teknik ayrıntı göstermeden hata metni: yetki hataları olduğu gibi, diğerleri genel. */
export function kullaniciHatasi(e: unknown): Error {
  if (e instanceof YetkiHatasi) return e;
  const m = e instanceof Error ? e.message : String(e);
  if (/Geçerli bir e-posta|aralıkta değil|listesinde yok|eklenebilir/.test(m)) return new Error(m);
  return new Error('İşlem şu an yapılamadı, lütfen tekrar deneyin.');
}
