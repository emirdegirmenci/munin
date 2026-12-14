/** Ek grafikler: KPI sparkline, takvim ısı haritası, ağaç haritası. */
import { hideTip, seqColor, showTip, TipRow, useWidth } from '@/dashboard/charts';

const MON = ['', 'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

// ------------------------------------------------------------ sparkline

export function Sparkline({
  values,
  labels,
  color = 'var(--red)',
  format = (v: number) => String(v),
}: {
  values: number[];
  labels: string[];
  color?: string;
  format?: (v: number) => string;
}) {
  const W = 200;
  const H = 34;
  const max = Math.max(1e-9, ...values);
  const x = (i: number) => 3 + (i / Math.max(1, values.length - 1)) * (W - 6);
  const y = (v: number) => H - 4 - (v / max) * (H - 9);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${d} L${x(values.length - 1)},${H} L${x(0)},${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', width: '100%', height: 34, marginTop: 8 }}>
      <path d={area} fill={color} opacity={0.08} />
      <path d={d} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
      {values.map((v, i) => (
        <rect
          key={i}
          x={x(i) - W / values.length / 2}
          y={0}
          width={W / values.length}
          height={H}
          fill="transparent"
          onMouseMove={(e) => showTip(e, <TipRow label={labels[i]} value={format(v)} />)}
          onMouseLeave={hideTip}
        />
      ))}
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1] ?? 0)} r={2.6} fill={color} />
    </svg>
  );
}

// ------------------------------------------------------------ takvim ısı haritası

export function CalendarHeat({
  data,
  onSelectMonth,
  selectedMonths,
}: {
  data: { date: string; count: number }[];
  onSelectMonth: (m: string) => void;
  selectedMonths: ReadonlySet<string>;
}) {
  const [ref, width] = useWidth();
  if (data.length === 0) return null;
  const first = new Date(`${data[0].date}T00:00:00`);
  const offset = (first.getDay() + 6) % 7; // Pazartesi = 0
  const gap = 3;
  const weeks = Math.ceil((data.length + offset) / 7);
  const cell = Math.max(9, Math.min(18, (width - 34) / weeks - gap));
  const W = 34 + weeks * (cell + gap);
  const H = 22 + 7 * (cell + gap);
  const max = Math.max(1, ...data.map((d) => d.count));
  const monthPos: { m: string; x: number }[] = [];
  data.forEach((d, i) => {
    if (d.date.endsWith('-01') || i === 0) {
      monthPos.push({ m: d.date.slice(0, 7), x: 34 + Math.floor((i + offset) / 7) * (cell + gap) });
    }
  });
  return (
    <div className="chart" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: W, maxWidth: '100%' }} role="img">
        {monthPos.map(({ m, x }) => (
          <text
            key={m}
            className="tick"
            x={x}
            y={11}
            style={{ cursor: 'pointer', fontWeight: selectedMonths.has(m) ? 700 : 400 }}
            onClick={() => onSelectMonth(m)}
          >
            {MON[Number(m.slice(5, 7))]}
          </text>
        ))}
        {['Pzt', '', 'Çar', '', 'Cum', '', 'Paz'].map((l, i) =>
          l ? (
            <text key={i} className="tick" x={26} y={20 + i * (cell + gap) + cell - 2} textAnchor="end">
              {l}
            </text>
          ) : null
        )}
        {data.map((d, i) => {
          const w = Math.floor((i + offset) / 7);
          const r = (i + offset) % 7;
          const dim = selectedMonths.size > 0 && !selectedMonths.has(d.date.slice(0, 7));
          return (
            <rect
              key={d.date}
              className={`mark ${dim ? 'dim' : ''}`}
              x={34 + w * (cell + gap)}
              y={20 + r * (cell + gap)}
              width={cell}
              height={cell}
              rx={2.5}
              fill={seqColor(d.count, max)}
              onClick={() => onSelectMonth(d.date.slice(0, 7))}
              onMouseMove={(e) =>
                showTip(e, <><b>{d.date.split('-').reverse().join('.')}</b><TipRow label="Duyuru" value={String(d.count)} /></>)
              }
              onMouseLeave={hideTip}
            />
          );
        })}
      </svg>
    </div>
  );
}

// ------------------------------------------------------------ ağaç haritası (squarified)

export interface TreeItem {
  key: string;
  label: string;
  value: number;
  color: string;
  group: string;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function squarify(items: TreeItem[], box: Box): (TreeItem & Box)[] {
  const total = items.reduce((s, i) => s + i.value, 0);
  if (!total) return [];
  const scale = (box.w * box.h) / total;
  const nodes = items.map((it) => ({ it, a: it.value * scale }));
  const out: (TreeItem & Box)[] = [];
  let rect = { ...box };
  let row: typeof nodes = [];
  const worst = (r: typeof nodes, side: number) => {
    const s = r.reduce((t, n) => t + n.a, 0);
    const mx = Math.max(...r.map((n) => n.a));
    const mn = Math.min(...r.map((n) => n.a));
    return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn));
  };
  const layoutRow = (r: typeof nodes) => {
    const s = r.reduce((t, n) => t + n.a, 0);
    if (rect.w >= rect.h) {
      const w = s / rect.h;
      let y = rect.y;
      for (const n of r) {
        const h = n.a / w;
        out.push({ ...n.it, x: rect.x, y, w, h });
        y += h;
      }
      rect = { x: rect.x + w, y: rect.y, w: rect.w - w, h: rect.h };
    } else {
      const h = s / rect.w;
      let x = rect.x;
      for (const n of r) {
        const w = n.a / h;
        out.push({ ...n.it, x, y: rect.y, w, h });
        x += w;
      }
      rect = { x: rect.x, y: rect.y + h, w: rect.w, h: rect.h - h };
    }
  };
  for (const n of nodes) {
    const side = Math.min(rect.w, rect.h);
    if (row.length === 0 || worst([...row, n], side) <= worst(row, side)) row.push(n);
    else {
      layoutRow(row);
      row = [n];
    }
  }
  if (row.length) layoutRow(row);
  return out;
}

function fit(s: string, px: number, charPx: number): string {
  const n = Math.floor(px / charPx);
  return s.length <= n ? s : `${s.slice(0, Math.max(1, n - 1))}…`;
}

export function Treemap({
  items,
  selected,
  onSelect,
  height = 360,
}: {
  items: TreeItem[];
  selected: ReadonlySet<string>;
  onSelect: (key: string) => void;
  height?: number;
}) {
  const [ref, W] = useWidth(760);
  const H = height;
  const total = items.reduce((s, i) => s + i.value, 0);
  const cells = squarify(
    items.filter((i) => i.value > 0).sort((a, b) => b.value - a.value),
    { x: 0, y: 0, w: W, h: H }
  );
  return (
    <div className="chart" ref={ref}>
      {!cells.length && <div className="empty">Seçili filtrelere uyan kayıt bulunamadı.</div>}
      <svg viewBox={`0 0 ${W} ${H}`} role="img">
        {cells.map((c, i) => {
          const dim = selected.size > 0 && !selected.has(c.key);
          const big = c.w > 92 && c.h > 42;
          const mid = c.w > 40 && c.h > 22;
          return (
            <g
              key={c.key}
              className={`mark ${dim ? 'dim' : ''}`}
              onClick={() => onSelect(c.key)}
              onMouseMove={(e) =>
                showTip(e, <><b>{c.label}</b><TipRow color={c.color} label={c.group} value={`${c.value} · %${((c.value / total) * 100).toFixed(1)}`} /></>)
              }
              onMouseLeave={hideTip}
            >
              <rect
                className="tm-cell"
                x={c.x + 1}
                y={c.y + 1}
                width={Math.max(0, c.w - 2)}
                height={Math.max(0, c.h - 2)}
                rx={4}
                fill={c.color}
                style={{ animationDelay: `${i * 25}ms` }}
              />
              {big && (
                <>
                  <text x={c.x + 9} y={c.y + 19} fill="#fff" style={{ fontSize: 12.5, fontWeight: 600 }}>
                    {fit(c.label, c.w - 16, 7)}
                  </text>
                  <text x={c.x + 9} y={c.y + 38} fill="#fff" style={{ fontSize: 18, fontWeight: 700 }}>
                    {c.value}
                  </text>
                </>
              )}
              {!big && mid && (
                <text x={c.x + 6} y={c.y + 15} fill="#fff" style={{ fontSize: 11, fontWeight: 600 }}>
                  {c.value}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
