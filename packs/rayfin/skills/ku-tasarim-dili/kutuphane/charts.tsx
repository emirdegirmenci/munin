/**
 * Panonun grafik bileşenleri: bağımlılıksız SVG/HTML.
 * Kurallar (dataviz skill): ince işaretler, 4px yuvarlak uç, 2px yüzey boşluğu,
 * tek eksen, 2+ seride lejant, seçili olmayan işaretler soluk, her işarette
 * hover ipucu, tıklama = filtre.
 */
import React, { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

// ------------------------------------------------------------ ipucu

export interface TipState {
  x: number;
  y: number;
  body: ReactNode;
}

let setGlobalTip: ((t: TipState | null) => void) | null = null;

export function TooltipLayer() {
  const [tip, setTip] = useState<TipState | null>(null);
  useEffect(() => {
    setGlobalTip = setTip;
    return () => {
      setGlobalTip = null;
    };
  }, []);
  if (!tip) return null;
  const left = Math.min(tip.x + 14, window.innerWidth - 320);
  const top = Math.min(tip.y + 14, window.innerHeight - 120);
  return (
    <div className="tip" style={{ left, top }} role="tooltip">
      {tip.body}
    </div>
  );
}

export function showTip(e: { clientX: number; clientY: number }, body: ReactNode) {
  setGlobalTip?.({ x: e.clientX, y: e.clientY, body });
}
export function hideTip() {
  setGlobalTip?.(null);
}

export function TipRow({ color, label, value }: { color?: string; label: string; value: string }) {
  return (
    <div className="row">
      {color && <i style={{ background: color }} />}
      <span>{label}</span>
      <b style={{ marginLeft: 'auto', paddingLeft: 12 }}>{value}</b>
    </div>
  );
}

// ------------------------------------------------------------ sayarak gelen sayı

export function useCountUp(target: number, ms = 700): number {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setV(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      const cur = a + (target - a) * e;
      from.current = cur; // hedef yarıda değişirse ekrandaki değerden devam et
      setV(cur);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

// ------------------------------------------------------------ genişlik ölçümü

/** Kapsayıcının gerçek genişliği (px). SVG bu genişlikte çizilir; yazılar ölçeklenmez. */
export function useWidth(fallback = 720): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const nw = Math.round(el.getBoundingClientRect().width);
      if (nw > 0) setW((old) => (old === nw ? old : nw));
    };
    measure(); // ilk çizimde, kare beklemeden
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return [ref, w];
}

// ------------------------------------------------------------ eksen yardımcıları

export function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function ticks(max: number): number[] {
  // Tam sayılı adım: 250 → 0,50,…,250; 200 → 0,50,…,200; 25 → 0,5,…,25.
  const n = [4, 5, 2, 3].find((k) => Number.isInteger(max / k)) ?? 4;
  return Array.from({ length: n + 1 }, (_, i) => (max / n) * i);
}

export interface Series {
  key: string;
  label: string;
  color: string;
}

// ------------------------------------------------------------ yığılmış sütun

export interface StackedColumnsProps {
  categories: { key: string; label: string }[];
  series: Series[];
  values: (cat: string, ser: string) => number;
  selected: ReadonlySet<string>;
  onSelect: (cat: string) => void;
  height?: number;
  note?: (cat: string) => string | undefined;
  showTotals?: boolean;
  format?: (v: number) => string;
}

export function StackedColumns({
  categories,
  series,
  values,
  selected,
  onSelect,
  height = 240,
  note,
  showTotals = true,
  format = (v: number) => String(Math.round(v)),
}: StackedColumnsProps) {
  const [ref, W] = useWidth();
  const H = height;
  const m = { t: 18, r: 8, b: 26, l: 34 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const totals = categories.map((c) => series.reduce((s, sr) => s + values(c.key, sr.key), 0));
  const max = niceMax(Math.max(1, ...totals));
  const bw = iw / categories.length;
  const barW = Math.min(46, bw * 0.62);
  const y = (v: number) => (v / max) * ih;
  return (
    <div className="chart" ref={ref}>
      <div className="legend">
        {series.map((s) => (
          <span key={s.key}>
            <i style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img">
        {ticks(max).map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={m.t + ih - y(t)} y2={m.t + ih - y(t)} stroke={t === 0 ? 'var(--axis)' : 'var(--grid)'} />
            <text className="tick" x={m.l - 6} y={m.t + ih - y(t) + 4} textAnchor="end">
              {format(t)}
            </text>
          </g>
        ))}
        {categories.map((c, i) => {
          const x = m.l + i * bw + (bw - barW) / 2;
          let acc = 0;
          const dim = selected.size > 0 && !selected.has(c.key);
          const nonZero = series.filter((s) => values(c.key, s.key) > 0);
          return (
            <g
              key={c.key}
              className={`mark ${dim ? 'dim' : ''}`}
              onClick={() => onSelect(c.key)}
              onMouseMove={(e) =>
                showTip(
                  e,
                  <>
                    <b>{c.label}</b>
                    {series.map((s) => (
                      <TipRow key={s.key} color={s.color} label={s.label} value={format(values(c.key, s.key))} />
                    ))}
                    <TipRow label="Toplam" value={format(totals[i])} />
                    {note?.(c.key) && <div style={{ marginTop: 4, opacity: 0.8 }}>{note(c.key)}</div>}
                  </>
                )
              }
              onMouseLeave={hideTip}
            >
              <rect x={m.l + i * bw} y={m.t} width={bw} height={ih} fill="transparent" />
              {series.map((s) => {
                const v = values(c.key, s.key);
                if (v <= 0) return null;
                const h = y(v);
                const top = m.t + ih - acc - h;
                acc += h;
                const isTop = s.key === nonZero[nonZero.length - 1]?.key;
                const gap = isTop ? 0 : 2;
                return (
                  <path
                    key={s.key}
                    className="grow-y seg-anim"
                    style={{ animationDelay: `${i * 30}ms`, d: `path("${roundTop(x, top, barW, Math.max(0, h - gap), isTop ? 4 : 0)}")` } as React.CSSProperties}
                    fill={s.color}
                  />
                );
              })}
              {showTotals && (
                <text className="lbl-strong val-anim" x={x + barW / 2} y={m.t + ih - y(totals[i]) - 5} textAnchor="middle" style={{ transform: 'none' }}>
                  {format(totals[i])}
                </text>
              )}
              <text className="tick" x={x + barW / 2} y={H - 8} textAnchor="middle">
                {c.label}
              </text>
              {note?.(c.key) && (
                <text className="tick" x={x + barW / 2 + 12} y={H - 8} fill="var(--red)">
                  *
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function roundTop(x: number, y: number, w: number, h: number, r: number): string {
  if (h <= 0) return '';
  const rr = Math.min(r, h, w / 2);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
}

// ------------------------------------------------------------ yatay çubuk listesi

export interface HBarItem {
  key: string;
  label: string;
  parts: { value: number; color: string; label: string }[];
}

export function HBarList({
  items,
  selected,
  onSelect,
  max,
  limit = 12,
  showShare,
  total,
}: {
  items: HBarItem[];
  selected: ReadonlySet<string>;
  onSelect: (key: string) => void;
  max?: number;
  limit?: number;
  showShare?: boolean;
  total?: number;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, limit);
  const mx = max ?? Math.max(1, ...items.map((it) => it.parts.reduce((s, p) => s + p.value, 0)));
  if (items.length === 0) return <div className="empty">Seçili filtrelere uyan kayıt bulunamadı.</div>;
  return (
    <div className="hbars">
      {shown.map((it, i) => {
        const sum = it.parts.reduce((s, p) => s + p.value, 0);
        const dim = selected.size > 0 && !selected.has(it.key);
        return (
          <div
            key={it.key}
            className={`hbar ${dim ? 'dim' : ''} ${selected.has(it.key) ? 'sel' : ''}`}
            onClick={() => onSelect(it.key)}
            onMouseMove={(e) =>
              showTip(
                e,
                <>
                  <b>{it.label}</b>
                  {it.parts.length > 1 &&
                    it.parts.map((p) => <TipRow key={p.label} color={p.color} label={p.label} value={String(p.value)} />)}
                  <TipRow label="Toplam" value={String(sum)} />
                  {total ? <TipRow label="Pay" value={`%${((sum / total) * 100).toFixed(1)}`} /> : null}
                </>
              )
            }
            onMouseLeave={hideTip}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(it.key)}
          >
            <span className="nm" title={it.label}>
              {it.label}
            </span>
            <span className="tr">
              {it.parts
                .filter((p) => p.value > 0)
                .map((p, j, arr) => (
                  <span
                    key={p.label}
                    style={{
                      width: `${(p.value / mx) * 100}%`,
                      background: p.color,
                      borderRadius: j === arr.length - 1 ? '0 4px 4px 0' : 0,
                      animationDelay: `${i * 25}ms`,
                    }}
                  />
                ))}
            </span>
            <span className="num">
              {sum}
              {showShare && total ? <span style={{ color: 'var(--mute)', fontSize: 11 }}> </span> : null}
            </span>
          </div>
        );
      })}
      {items.length > limit && (
        <button className="chip" style={{ justifySelf: 'start', marginTop: 4 }} onClick={() => setAll((v) => !v)}>
          {all ? 'Daha az göster' : `Tümünü göster (${items.length})`}
        </button>
      )}
    </div>
  );
}

// ------------------------------------------------------------ ısı haritası (gün × saat)

const SEQ = ['#eef5fe', '#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];

export function seqColor(v: number, max: number): string {
  if (v <= 0) return '#f4f4f7';
  const i = Math.min(SEQ.length - 1, Math.max(1, Math.ceil((v / max) * (SEQ.length - 1))));
  return SEQ[i];
}

export function Heatmap({
  rows,
  cols,
  value,
  selected,
  onSelect,
}: {
  rows: string[];
  cols: number[];
  value: (r: number, c: number) => number;
  selected: ReadonlySet<string>;
  onSelect: (key: string) => void;
}) {
  const [ref, W] = useWidth();
  const cw = (W - 40) / cols.length;
  const ch = Math.max(22, Math.min(34, cw * 0.5));
  const H = rows.length * ch + 26;
  let max = 1;
  rows.forEach((_, r) => cols.forEach((c) => (max = Math.max(max, value(r, c)))));
  return (
    <div className="chart" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img">
        {rows.map((rl, r) => (
          <g key={rl}>
            <text className="tick" x={30} y={r * ch + ch / 2 + 4} textAnchor="end">
              {rl}
            </text>
            {cols.map((c, ci) => {
              const v = value(r, c);
              const key = `${r}-${c}`;
              const dim = selected.size > 0 && !selected.has(key);
              return (
                <rect
                  key={c}
                  className={`mark ${dim ? 'dim' : ''}`}
                  x={40 + ci * cw + 1}
                  y={r * ch + 1}
                  width={cw - 2}
                  height={ch - 2}
                  rx={3}
                  fill={seqColor(v, max)}
                  style={{ transition: 'fill .45s ease' }}
                  onClick={() => onSelect(key)}
                  onMouseMove={(e) => showTip(e, <><b>{rl} · {String(c).padStart(2, '0')}:00–{String(c).padStart(2, '0')}:59</b><TipRow label="Duyuru" value={String(v)} /></>)}
                  onMouseLeave={hideTip}
                />
              );
            })}
          </g>
        ))}
        {cols.map((c, ci) =>
          ci % 2 === 0 ? (
            <text key={c} className="tick" x={40 + ci * cw + cw / 2} y={H - 8} textAnchor="middle">
              {String(c).padStart(2, '0')}
            </text>
          ) : null
        )}
      </svg>
      <div className="legend" style={{ marginTop: 6 }}>
        <span>Az</span>
        {SEQ.slice(1).map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
        <span>Çok (en yüksek: {max} duyuru)</span>
      </div>
    </div>
  );
}

// ------------------------------------------------------------ günlük çizgi

export function DailyLine({
  data,
  color = '#1b64be',
}: {
  data: { date: string; count: number; avg7: number }[];
  color?: string;
}) {
  const [ref, W] = useWidth();
  const H = 200;
  const m = { t: 12, r: 10, b: 24, l: 30 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const max = niceMax(Math.max(1, ...data.map((d) => d.count)));
  const x = (i: number) => m.l + (i / Math.max(1, data.length - 1)) * iw;
  const y = (v: number) => m.t + ih - (v / max) * ih;
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const avgPath = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.avg7).toFixed(1)}`).join(' ');
  const monthStarts = data.map((d, i) => ({ d, i })).filter(({ d }) => d.date.endsWith('-01'));
  return (
    <div className="chart" ref={ref}>
      <div className="legend">
        <span>
          <i style={{ background: '#9dc8f7' }} />
          Günlük duyuru
        </span>
        <span>
          <i style={{ background: color, height: 3 }} />7 günlük ortalama
        </span>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        onMouseMove={(e) => {
          const r = svgRef.current!.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((px - m.l) / iw) * (data.length - 1));
          if (i >= 0 && i < data.length) {
            setHover(i);
            const d = data[i];
            showTip(e, <><b>{d.date.split('-').reverse().join('.')}</b><TipRow color="#9dc8f7" label="Duyuru" value={String(d.count)} /><TipRow color={color} label="7 gün ort." value={d.avg7.toFixed(1)} /></>);
          }
        }}
        onMouseLeave={() => {
          setHover(null);
          hideTip();
        }}
      >
        {ticks(max).map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'var(--axis)' : 'var(--grid)'} />
            <text className="tick" x={m.l - 6} y={y(t) + 4} textAnchor="end">
              {Math.round(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) =>
          d.count > 0 ? (
            <rect key={d.date} x={x(i) - 0.9} y={y(d.count)} width={1.8} height={m.t + ih - y(d.count)} fill="#9dc8f7" />
          ) : null
        )}
        <path d={avgPath} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
        {monthStarts.map(({ d, i }) => (
          <text key={d.date} className="tick" x={x(i)} y={H - 6} textAnchor="start">
            {['', 'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'][Number(d.date.slice(5, 7))]}
          </text>
        ))}
        {hover !== null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={m.t} y2={m.t + ih} stroke="var(--ink)" strokeOpacity={0.35} />
            <circle cx={x(hover)} cy={y(data[hover].avg7)} r={4} fill={color} stroke="#fff" strokeWidth={2} />
          </g>
        )}
      </svg>
    </div>
  );
}

// ------------------------------------------------------------ oran şeridi (pay)

export function ShareStrip({ parts, withCount }: { parts: { label: string; value: number; color: string }[]; withCount?: boolean }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  return (
    <div>
      <div style={{ display: 'flex', gap: 2, height: 14 }}>
        {parts
          .filter((p) => p.value > 0)
          .map((p, i, arr) => (
            <span
              key={p.label}
              onMouseMove={(e) => showTip(e, <><TipRow color={p.color} label={p.label} value={`${p.value} · %${((p.value / total) * 100).toFixed(1)}`} /></>)}
              onMouseLeave={hideTip}
              style={{
                flexGrow: p.value,
                background: p.color,
                borderRadius: i === 0 ? '4px 0 0 4px' : i === arr.length - 1 ? '0 4px 4px 0' : 0,
                transition: 'flex-grow .6s cubic-bezier(.2,.7,.2,1)',
              }}
            />
          ))}
      </div>
      <div className="legend" style={{ marginTop: 8 }}>
        {parts.map((p) => (
          <span key={p.label}>
            <i style={{ background: p.color }} />
            {p.label} <b style={{ color: 'var(--ink)' }}>%{((p.value / total) * 100).toFixed(0)}</b>
            {withCount && <span> · {p.value}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
