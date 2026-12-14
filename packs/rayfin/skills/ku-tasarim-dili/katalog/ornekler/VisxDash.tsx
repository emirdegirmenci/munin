import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AxisBottom, AxisLeft } from '@visx/axis';
import { curveMonotoneX } from '@visx/curve';
import { GridRows } from '@visx/grid';
import { Group } from '@visx/group';
import { HeatmapRect } from '@visx/heatmap';
import { scaleBand, scaleLinear, scaleOrdinal } from '@visx/scale';
import { AreaClosed, Bar, BarStack, LinePath, Pie } from '@visx/shape';
import { CHANNELS, HOURS, TOTAL, WEEKDAYS, departments, heat, heatMax, monthly, topics, weekly } from './data';
import { Shell } from './Shell';
import { KU, KU_SERIES } from '../../ku-tema/palette';
import { kuSequential, kuVisxGrid, kuVisxTick } from '../../ku-tema/visx';

// Elle, minimal düzen; renkler KU (ku-tema/visx.ts): mürekkep + kırmızı vurgu, veri renkleri KU sırası.
const INK = KU.ink;
const ACC = KU.red;
const CH_COLORS = KU_SERIES.slice(0, 3);
const tick = kuVisxTick;

function Sized({ children }: { children: (w: number, h: number) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [s, setS] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(() => setS({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setS({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ width: '100%', height: '100%' }}>
      {s.w > 0 && children(s.w, s.h)}
    </div>
  );
}

function Monthly({ w, h }: { w: number; h: number }) {
  const m = { t: 26, r: 8, b: 24, l: 34 };
  const x = scaleBand<string>({ domain: monthly.map((d) => d.ay), range: [m.l, w - m.r], padding: 0.45 });
  const y = scaleLinear<number>({ domain: [0, 300], range: [h - m.b, m.t], nice: true });
  const color = scaleOrdinal<string, string>({ domain: CHANNELS.map((c) => c.key), range: CH_COLORS });
  return (
    <svg width={w} height={h}>
      <g fontSize={11} fill={KU.mute}>
        {CHANNELS.map((c, i) => (
          <g key={c.key} transform={`translate(${m.l + i * 120},8)`}>
            <rect width={9} height={9} fill={CH_COLORS[i]} />
            <text x={14} y={8.5}>
              {c.label}
            </text>
          </g>
        ))}
      </g>
      <GridRows scale={y} left={m.l} width={w - m.l - m.r} stroke={kuVisxGrid.stroke} numTicks={4} />
      <BarStack data={monthly} keys={CHANNELS.map((c) => c.key)} x={(d) => d.ay} xScale={x} yScale={y} color={color}>
        {(stacks) => stacks.map((s) => s.bars.map((b) => <rect key={`${s.index}-${b.index}`} x={b.x} y={b.y} width={b.width} height={b.height} fill={b.color} />))}
      </BarStack>
      <AxisBottom top={h - m.b} scale={x} hideTicks hideAxisLine tickLabelProps={tick} />
      <AxisLeft left={m.l} scale={y} numTicks={4} hideTicks hideAxisLine tickLabelProps={{ ...tick, textAnchor: 'end', dx: -4, dy: 3 }} />
    </svg>
  );
}

function Donut({ w, h }: { w: number; h: number }) {
  const r = Math.min(w * 0.42, h) / 2 - 6;
  return (
    <svg width={w} height={h}>
      <Group top={h / 2} left={r + 8}>
        <Pie data={topics} pieValue={(d) => d.value} outerRadius={r} innerRadius={r - 16} padAngle={0.012}>
          {(pie) => pie.arcs.map((a, i) => <path key={a.data.label} d={pie.path(a) ?? ''} fill={KU_SERIES[i]} />)}
        </Pie>
        <text textAnchor="middle" dy={6} fontSize={20} fontWeight={300} fill={INK}>
          {TOTAL.toLocaleString('tr-TR')}
        </text>
      </Group>
      <g transform={`translate(${2 * r + 34}, ${h / 2 - topics.length * 11})`} fontSize={12}>
        {topics.map((t, i) => (
          <g key={t.label} transform={`translate(0, ${i * 22})`}>
            <rect y={-8} width={8} height={8} fill={KU_SERIES[i]} />
            <text x={14} fill={KU.ink}>
              {t.label}
            </text>
            <text x={130} fill={KU.mute} textAnchor="end">
              %{Math.round((t.value / TOTAL) * 100)}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

function Dept({ w, h }: { w: number; h: number }) {
  const L = 128;
  const y = scaleBand<string>({ domain: departments.map((d) => d.label), range: [4, h - 4], padding: 0.55 });
  const x = scaleLinear<number>({ domain: [0, Math.max(...departments.map((d) => d.value))], range: [0, w - L - 44] });
  return (
    <svg width={w} height={h}>
      {departments.map((d, i) => (
        <g key={d.label} transform={`translate(0, ${y(d.label)})`}>
          <text y={y.bandwidth() / 2 + 4} fontSize={12} fill={KU.ink}>
            {d.label}
          </text>
          <Bar x={L} width={x(d.value)} height={y.bandwidth()} fill={i === 0 ? ACC : INK} />
          <text x={L + x(d.value) + 6} y={y.bandwidth() / 2 + 4} fontSize={11} fill={KU.mute}>
            {d.value}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Trend({ w, h }: { w: number; h: number }) {
  const m = { t: 10, r: 8, b: 24, l: 30 };
  const x = scaleLinear<number>({ domain: [0, weekly.length - 1], range: [m.l, w - m.r] });
  const y = scaleLinear<number>({ domain: [0, Math.max(...weekly.map((d) => d.adet))], range: [h - m.b, m.t], nice: true });
  const xb = scaleBand<string>({ domain: weekly.map((d) => d.hafta), range: [m.l, w - m.r] });
  return (
    <svg width={w} height={h}>
      <GridRows scale={y} left={m.l} width={w - m.l - m.r} stroke={kuVisxGrid.stroke} numTicks={4} />
      <AreaClosed data={weekly} x={(_, i) => x(i)} y={(d) => y(d.adet)} yScale={y} curve={curveMonotoneX} fill={ACC} fillOpacity={0.08} />
      <LinePath data={weekly} x={(_, i) => x(i)} y={(d) => y(d.adet)} curve={curveMonotoneX} stroke={INK} strokeWidth={1.5} />
      <circle cx={x(weekly.length - 1)} cy={y(weekly[weekly.length - 1].adet)} r={3.5} fill={ACC} />
      <AxisBottom top={h - m.b} scale={xb} hideTicks hideAxisLine tickValues={weekly.filter((_, i) => i % 8 === 0).map((d) => d.hafta)} tickLabelProps={tick} />
      <AxisLeft left={m.l} scale={y} numTicks={4} hideTicks hideAxisLine tickLabelProps={{ ...tick, textAnchor: 'end', dx: -4, dy: 3 }} />
    </svg>
  );
}

function Heat({ w, h }: { w: number; h: number }) {
  const L = 32;
  const B = 20;
  const cols = HOURS.map((hr, c) => ({ bin: hr, bins: WEEKDAYS.map((_, r) => ({ bin: r, count: heat[r][c] })) }));
  const cw = (w - L) / HOURS.length;
  const ch = (h - B) / WEEKDAYS.length;
  const xs = scaleLinear<number>({ domain: [0, HOURS.length], range: [0, w - L] });
  const ys = scaleLinear<number>({ domain: [0, WEEKDAYS.length], range: [0, h - B] });
  const seq = kuSequential(heatMax);
  return (
    <svg width={w} height={h}>
      {WEEKDAYS.map((d, r) => (
        <text key={d} x={0} y={r * ch + ch / 2 + 4} fontSize={11} fill={KU.mute}>
          {d}
        </text>
      ))}
      <Group left={L}>
        <HeatmapRect data={cols} xScale={(i) => xs(i) ?? 0} yScale={(i) => ys(i) ?? 0} binWidth={cw} binHeight={ch} gap={2} colorScale={(v) => seq(Number(v))} count={(b) => (b as { count: number }).count}>
          {(heatmap) => heatmap.map((col) => col.map((b) => <rect key={`${b.row}-${b.column}`} x={b.x} y={b.y} width={b.width} height={b.height} fill={b.color} />))}
        </HeatmapRect>
        {HOURS.map((hr, i) =>
          i % 2 === 0 ? (
            <text key={hr} x={i * cw + cw / 2} y={h - 4} fontSize={10} fill={KU.mute} textAnchor="middle">
              {hr}
            </text>
          ) : null,
        )}
      </Group>
    </svg>
  );
}

export default function VisxDash() {
  return (
    <Shell
      theme="t-visx"
      lib="@visx/*"
      monthly={<Sized>{(w, h) => <Monthly w={w} h={h} />}</Sized>}
      donut={<Sized>{(w, h) => <Donut w={w} h={h} />}</Sized>}
      dept={<Sized>{(w, h) => <Dept w={w} h={h} />}</Sized>}
      trend={<Sized>{(w, h) => <Trend w={w} h={h} />}</Sized>}
      extra={<Sized>{(w, h) => <Heat w={w} h={h} />}</Sized>}
    />
  );
}
