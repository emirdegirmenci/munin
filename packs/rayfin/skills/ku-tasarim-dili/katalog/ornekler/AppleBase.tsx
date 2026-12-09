import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHANNELS, HOURS, KPI_LIST, SUBTITLE, TITLE, TOTAL, WEEKDAYS, departments, heat, heatMax, monthly, topics, weekly } from './data';
import { ANIM } from './mode';
import { KU, KU_SERIES, KU_SERIES_DARK, kuSeq } from '../../ku-tema/palette';
import '../styles/apple.css';

/** Apple sade (açık) ve Apple koyu/cam aynı iskeleti paylaşır; renk ve yüzey farklı. */
export function AppleBase({ dark }: { dark: boolean }) {
  const T = dark
    ? {
        // KU sırası, koyu zemin için açıklık ayarlı (ku-tema/palette.ts KU_SERIES_DARK)
        series: KU_SERIES_DARK.slice(0, 3),
        pie: KU_SERIES_DARK.slice(0, 5),
        accent: '#e04a5e',
        grid: 'rgba(255,255,255,0.08)',
        tick: 'rgba(235,235,245,0.55)',
        tipBg: 'rgba(40,40,44,0.95)',
        tipInk: '#f5f5f7',
        heat: (v: number) => `rgba(63,134,224,${0.1 + (v / heatMax) * 0.85})`,
      }
    : {
        series: KU_SERIES.slice(0, 3),
        pie: KU_SERIES.slice(0, 5),
        accent: KU.red as string,
        grid: '#ececf0',
        tick: '#86868b',
        tipBg: '#ffffff',
        tipInk: '#1d1d1f',
        heat: (v: number) => kuSeq(v, heatMax),
      };
  const card = dark
    ? 'rounded-[18px] bg-white/[0.06] backdrop-blur-2xl ring-1 ring-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.35)]'
    : 'rounded-[14px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]';
  const h3 = dark ? 'text-[13px] font-medium text-white/90' : 'text-[13px] font-medium text-[#1d1d1f]';
  const sub = dark ? 'text-[12px] text-white/45' : 'text-[12px] text-[#86868b]';
  const tip = {
    contentStyle: {
      background: T.tipBg,
      border: 'none',
      borderRadius: 10,
      boxShadow: '0 6px 24px rgba(0,0,0,.15)',
      color: T.tipInk,
      fontSize: 12,
    },
    cursor: { fill: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' },
  };
  const axis = { tick: { fill: T.tick, fontSize: 11 }, axisLine: false, tickLine: false } as const;
  const deptMax = Math.max(...departments.map((d) => d.value));

  return (
    <div
      className={`font-apple min-h-screen w-full antialiased ${dark ? 'dark text-white' : 'bg-[#f5f5f7] text-[#1d1d1f]'}`}
      style={
        dark
          ? {
              background:
                'radial-gradient(1200px 700px at 15% 0%, #2b3a67 0%, transparent 60%), radial-gradient(900px 600px at 100% 100%, #4a2559 0%, transparent 55%), #0b0b0f',
              color: '#f5f5f7',
            }
          : undefined
      }
    >
      <div className="mx-auto max-w-[1360px] px-10 py-7">
        <header className="mb-6 flex items-end justify-between">
          <div>
            <p className={`${sub} mb-1 tracking-wide`}>{SUBTITLE}</p>
            <h1 className="text-[28px] font-semibold tracking-[-0.02em]">{TITLE}</h1>
          </div>
          <div className={`flex rounded-[9px] p-[3px] text-[12px] ${dark ? 'bg-white/10' : 'bg-[#e8e8ed]'}`}>
            {['9 ay', '6 ay', '3 ay'].map((s, i) => (
              <span
                key={s}
                className={`rounded-[7px] px-3 py-1 ${i === 0 ? (dark ? 'bg-white/20 text-white' : 'bg-white text-[#1d1d1f] shadow-sm') : dark ? 'text-white/60' : 'text-[#6e6e73]'}`}
              >
                {s}
              </span>
            ))}
          </div>
        </header>

        <section className="mb-5 grid grid-cols-4 gap-5">
          {KPI_LIST.map((k) => (
            <div key={k.key} className={`${card} px-6 py-5`}>
              <div className={sub}>{k.label}</div>
              <div className="mt-1 text-[32px] font-semibold tracking-[-0.03em] tabular-nums">{k.value}</div>
              <div className={sub}>{k.note}</div>
            </div>
          ))}
        </section>

        <section className="mb-5 grid grid-cols-3 gap-5">
          <div className={`${card} col-span-2 p-6`}>
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className={h3}>Aylık duyuru · kanala göre</h3>
              <div className={`flex gap-4 ${sub}`}>
                {CHANNELS.map((c, i) => (
                  <span key={c.key} className="inline-flex items-center gap-1.5">
                    <i className="inline-block h-2 w-2 rounded-full" style={{ background: T.series[i] }} />
                    {c.label}
                  </span>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthly} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke={T.grid} />
                <XAxis dataKey="ay" {...axis} />
                <YAxis {...axis} width={34} />
                <Tooltip {...tip} />
                {CHANNELS.map((c, i) => (
                  <Bar
                    key={c.key}
                    dataKey={c.key}
                    name={c.label}
                    stackId="a"
                    fill={T.series[i]}
                    radius={i === CHANNELS.length - 1 ? [6, 6, 0, 0] : 0}
                    isAnimationActive={ANIM}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className={`${card} p-6`}>
            <h3 className={h3}>Konu dağılımı</h3>
            <div className="flex items-center gap-4">
              <div className="relative h-[220px] w-[190px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={topics} dataKey="value" nameKey="label" innerRadius={62} outerRadius={86} paddingAngle={2} stroke="none" isAnimationActive={ANIM}>
                      {topics.map((t, i) => (
                        <Cell key={t.label} fill={T.pie[i]} />
                      ))}
                    </Pie>
                    <Tooltip {...tip} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[22px] font-semibold tabular-nums">{TOTAL.toLocaleString('tr-TR')}</span>
                  <span className={sub}>duyuru</span>
                </div>
              </div>
              <ul className="w-full space-y-2 text-[12.5px]">
                {topics.map((t, i) => (
                  <li key={t.label} className="flex items-center gap-2">
                    <i className="inline-block h-2 w-2 rounded-full" style={{ background: T.pie[i] }} />
                    <span className={dark ? 'text-white/80' : ''}>{t.label}</span>
                    <span className={`ml-auto tabular-nums ${sub}`}>%{Math.round((t.value / TOTAL) * 100)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-3 gap-5">
          <div className={`${card} p-6`}>
            <h3 className={`${h3} mb-4`}>Birimler</h3>
            <ul className="space-y-[13px]">
              {departments.map((d, i) => (
                <li key={d.label} className="grid grid-cols-[132px_1fr_40px] items-center gap-3 text-[12.5px]">
                  <span className={`truncate ${dark ? 'text-white/80' : ''}`}>{d.label}</span>
                  <span className={`h-[7px] rounded-full ${dark ? 'bg-white/10' : 'bg-[#f0f0f3]'}`}>
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${(d.value / deptMax) * 100}%`, background: i === 0 ? T.accent : dark ? 'rgba(255,255,255,0.45)' : '#a1a1a6' }}
                    />
                  </span>
                  <span className={`text-right tabular-nums ${sub}`}>{d.value}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className={`${card} p-6`}>
            <h3 className={h3}>Haftalık eğilim</h3>
            <ResponsiveContainer width="100%" height={196}>
              <AreaChart data={weekly} margin={{ top: 12, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id={dark ? 'gd' : 'gl'} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={T.series[0]} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={T.series[0]} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={T.grid} />
                <XAxis dataKey="hafta" {...axis} interval={7} />
                <YAxis {...axis} width={30} />
                <Tooltip {...tip} />
                <Area type="monotone" dataKey="adet" name="Duyuru" stroke={T.series[0]} strokeWidth={2} fill={`url(#${dark ? 'gd' : 'gl'})`} isAnimationActive={ANIM} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className={`${card} p-6`}>
            <h3 className={`${h3} mb-4`}>Gün × saat yoğunluğu</h3>
            <div className="grid grid-cols-[30px_repeat(11,1fr)] gap-[3px] text-[10.5px]">
              {WEEKDAYS.map((d, r) => (
                <div key={d} className="contents">
                  <span className={`${sub} self-center text-[11px]`}>{d}</span>
                  {HOURS.map((h, c) => (
                    <span key={h} title={`${d} ${h}:00 · ${heat[r][c]}`} className="h-[26px] rounded-[5px]" style={{ background: T.heat(heat[r][c]) }} />
                  ))}
                </div>
              ))}
              <span />
              {HOURS.map((h) => (
                <span key={h} className={`text-center ${sub} text-[10.5px]`}>
                  {h % 2 === 0 ? h : ''}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
