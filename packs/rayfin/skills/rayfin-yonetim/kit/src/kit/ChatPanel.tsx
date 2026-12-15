/**
 * rayfin-yonetim kiti — analiz asistanı paneli (isteğe bağlı: kit.py kur --chatbot). Elle değiştirme.
 * - Gemini sunucu tarafındaki askAnalyst fonksiyonu üzerinden çağrılır; anahtar tarayıcıya hiç gelmez.
 * - Sohbet yalnız bu sekmede, bellekte tutulur; eski sohbetler listelenmez. Sunucu her soruyu denetim için kaydeder.
 * - Panoda açık olan sayfa/dönem bağlam olarak gider; sunucu yalnız bilinen değerleri kabul eder.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { kitFonksiyon } from './api';
import { track } from './kullanim';

import './kit.css';

interface Msg {
  role: 'user' | 'model';
  text: string;
  steps?: string[];
  error?: boolean;
}

const MAX_QUESTIONS = 20;
const SORRY = 'Şu an bir sorunla karşılaştık, ekibimiz ilgileniyor. Lütfen biraz sonra tekrar deneyin.';

function newSessionId(): string {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

// ------------------------------------------------------------ küçük markdown

function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(<b key={m.index}>{m[1]}</b>);
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

function Markdown({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*\|/.test(l)) {
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        const cells = lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      blocks.push(
        <table key={`t${i}`} className="chat-tbl">
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri}>{r.map((c, ci) => (ri === 0 ? <th key={ci}>{inline(c)}</th> : <td key={ci}>{inline(c)}</td>))}</tr>
            ))}
          </tbody>
        </table>
      );
      continue;
    }
    if (/^\s*[-*•]\s+/.test(l) || /^\s*\d+[.)]\s+/.test(l)) {
      const items: string[] = [];
      while (i < lines.length && (/^\s*[-*•]\s+/.test(lines[i]) || /^\s*\d+[.)]\s+/.test(lines[i]))) {
        items.push(lines[i].replace(/^\s*([-*•]|\d+[.)])\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`u${i}`}>
          {items.map((t, k) => (
            <li key={k}>{inline(t)}</li>
          ))}
        </ul>
      );
      continue;
    }
    if (/^#{1,4}\s+/.test(l)) blocks.push(<p key={`h${i}`} className="chat-h">{inline(l.replace(/^#+\s+/, ''))}</p>);
    else if (l.trim()) blocks.push(<p key={`p${i}`}>{inline(l)}</p>);
    i++;
  }
  return <>{blocks}</>;
}

// ------------------------------------------------------------ yazıyormuş gibi gösterme

function useTypewriter(full: string, active: boolean, onDone: () => void) {
  const [n, setN] = useState(active ? 0 : full.length);
  useEffect(() => {
    if (!active) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setN(full.length);
      onDone();
      return;
    }
    let i = 0;
    const step = Math.max(2, Math.round(full.length / 160)); // ~3 sn'de biter
    const t = window.setInterval(() => {
      i = Math.min(full.length, i + step);
      setN(i);
      if (i >= full.length) {
        window.clearInterval(t);
        onDone();
      }
    }, 18);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full, active]);
  return full.slice(0, n);
}

function ModelMessage({ msg, animate, onDone }: { msg: Msg; animate: boolean; onDone: () => void }) {
  const [stepsShown, setStepsShown] = useState(animate ? 0 : (msg.steps?.length ?? 0));
  const steps = msg.steps ?? [];
  const stepsDone = stepsShown >= steps.length;
  useEffect(() => {
    if (!animate || stepsDone) return;
    const t = window.setTimeout(() => setStepsShown((s) => s + 1), 420);
    return () => window.clearTimeout(t);
  }, [animate, stepsShown, stepsDone]);
  const text = useTypewriter(msg.text, animate && stepsDone, onDone);
  return (
    <div className="chat-msg model">
      {steps.length > 0 && (
        <div className="chat-steps">
          {steps.slice(0, stepsShown).map((s, i) => (
            <div key={i} className="chat-step">
              <span className="dot" />
              {s}
            </div>
          ))}
        </div>
      )}
      {stepsDone && (
        <div className="chat-body">
          <Markdown text={text} />
          {animate && text.length < msg.text.length && <span className="caret" />}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------ panel

interface AskOut {
  answer: string;
  status: string;
  steps: string[];
}

export interface ChatPanelProps {
  /** Panelin alt başlığı, ör. "Gemini · Genel Sekreterlik verisi üzerinde". */
  altBaslik: string;
  oneriler: string[];
  /** Sunucuya giden bağlam (sayfa, dönem…). */
  baglam: Record<string, unknown>;
  /** Altta gösterilen bağlam açıklaması, ör. "İnşaat · Son 120 gün". */
  baglamMetni: string;
  email: string;
}

export function ChatPanel({ altBaslik, oneriler, baglam, baglamMetni, email }: ChatPanelProps) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [animIdx, setAnimIdx] = useState<number | null>(null);
  const [session, setSession] = useState(newSessionId);
  const scroller = useRef<HTMLDivElement>(null);
  const asked = msgs.filter((m) => m.role === 'user').length;

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  });

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy || asked >= MAX_QUESTIONS) return;
    setInput('');
    setMsgs((m) => [...m, { role: 'user', text: question }]);
    setBusy(true);
    try {
      const r = await kitFonksiyon<AskOut>('askAnalyst', { question, baglam, sessionId: session, email }, 120_000);
      setMsgs((m) => {
        setAnimIdx(m.length);
        return [...m, { role: 'model', text: r.answer, steps: r.steps, error: r.status !== 'ok' }];
      });
    } catch (e) {
      setMsgs((m) => [...m, { role: 'model', text: SORRY, error: true }]);
      console.warn('askAnalyst', e);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setMsgs([]);
    setAnimIdx(null);
    setSession(newSessionId());
    track('chat_new', String(baglam.sayfa ?? ''), '');
  }

  if (!open) {
    return (
      <button className="chat-fab" onClick={() => {
          setOpen(true);
          track('chat_open', String(baglam.sayfa ?? ''), '');
        }} aria-label="Analiz asistanını aç">
        <span className="spark" />
        Analiz asistanı
      </button>
    );
  }

  return (
    <aside className="chat-panel" aria-label="Analiz asistanı">
      <header className="chat-head">
        <div>
          <b>Analiz asistanı</b>
          <span>{altBaslik}</span>
        </div>
        <div className="chat-head-btns">
          <button onClick={reset} disabled={busy || msgs.length === 0} title="Sohbeti sil ve yeniden başla">
            Yeni sohbet
          </button>
          <button onClick={() => setOpen(false)} aria-label="Kapat">
            ×
          </button>
        </div>
      </header>

      <div className="chat-scroll" ref={scroller}>
        {msgs.length === 0 && (
          <div className="chat-empty">
            <p>Panodaki veriyle ilgili soru sorun. Asistan rakamları veriden hesaplar.</p>
            <div className="chat-sugs">
              {oneriler.map((s) => (
                <button key={s} onClick={() => void ask(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="chat-msg user">
              {m.text}
            </div>
          ) : (
            <ModelMessage key={i} msg={m} animate={i === animIdx} onDone={() => setAnimIdx(null)} />
          )
        )}
        {busy && (
          <div className="chat-msg model">
            <div className="chat-thinking">
              <span />
              <span />
              <span />
              Veri inceleniyor
            </div>
          </div>
        )}
      </div>

      <footer className="chat-foot">
        {baglamMetni && <div className="chat-filter">Panoda açık olan: {baglamMetni}</div>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask(input);
          }}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, 1000))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void ask(input);
              }
            }}
            placeholder={asked >= MAX_QUESTIONS ? 'Bu sohbette soru sınırına ulaşıldı. Yeni sohbet başlatın.' : 'Sorunuzu yazın…'}
            disabled={busy || asked >= MAX_QUESTIONS}
            rows={2}
          />
          <button type="submit" disabled={busy || !input.trim() || asked >= MAX_QUESTIONS}>
            Sor
          </button>
        </form>
        <div className="chat-note">Yanıtlar yapay zekâ tarafından üretilir; kararlarda kullanmadan önce lütfen kontrol ediniz.</div>
      </footer>
    </aside>
  );
}
