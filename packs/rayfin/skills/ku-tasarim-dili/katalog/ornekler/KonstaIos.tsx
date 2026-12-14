import { App, Block, BlockTitle, Card, List, ListItem, Navbar, Page, Segmented, SegmentedButton } from 'konsta/react';
import { useState } from 'react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, XAxis } from 'recharts';
import { CHANNELS, KPI_LIST, TOTAL, departments, monthly, topics } from './data';
import { ANIM } from './mode';
import '../styles/konsta.css';
import { KU, KU_SERIES } from '../../ku-tema/palette';

// iOS düzeni korunur; veri renkleri KU sırası, vurgu KU kırmızısı.
const IOS = KU_SERIES;

/** iPad dikey genişliğinde (834px) iOS temalı mobil pano. Masaüstünde ortalanmış cihaz çerçevesi içinde gösterilir. */
export default function KonstaIos() {
  const [seg, setSeg] = useState(0);
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(160deg,#e9edf5,#d9dee8)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 18 }}>
      <div style={{ width: 834, height: 864, borderRadius: 38, overflow: 'hidden', border: '10px solid #1c1c1e', boxShadow: '0 30px 60px rgba(0,0,0,.25)', position: 'relative' }}>
        <App theme="ios" safeAreas={false} className="!h-full">
          <Page>
            <Navbar title="Duyurular" subtitle="Nisan–Aralık 2026 · örnek veri" />
            <Block className="!my-4">
              <Segmented strong rounded>
                {['9 ay', '6 ay', '3 ay'].map((s, i) => (
                  <SegmentedButton key={s} active={seg === i} onClick={() => setSeg(i)}>
                    {s}
                  </SegmentedButton>
                ))}
              </Segmented>
            </Block>
            <div className="grid grid-cols-4 gap-3 px-4">
              {KPI_LIST.map((k) => (
                <div key={k.key} className="rounded-2xl bg-white px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
                  <div className="text-[12px] text-black/50">{k.label}</div>
                  <div className="text-[24px] font-semibold tracking-tight">{k.value}</div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-[1.5fr_1fr]">
              <Card header="Aylık duyuru · kanala göre" className="!mr-1.5">
                <div className="mb-1 flex gap-3 text-[11px] text-black/55">
                  {CHANNELS.map((c, i) => (
                    <span key={c.key} className="inline-flex items-center gap-1">
                      <i className="inline-block h-2 w-2 rounded-full" style={{ background: IOS[i] }} />
                      {c.label}
                    </span>
                  ))}
                </div>
                <ResponsiveContainer width="100%" height={170}>
                  <BarChart data={monthly} barCategoryGap="30%">
                    <XAxis dataKey="ay" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#8e8e93' }} />
                    {CHANNELS.map((c, i) => (
                      <Bar key={c.key} dataKey={c.key} stackId="a" fill={IOS[i]} radius={i === 2 ? [5, 5, 0, 0] : 0} isAnimationActive={ANIM} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </Card>
              <Card header="Konular" className="!ml-1.5">
                <div className="relative">
                  <ResponsiveContainer width="100%" height={150}>
                    <PieChart>
                      <Pie data={topics} dataKey="value" nameKey="label" innerRadius={46} outerRadius={66} paddingAngle={2} stroke="none" isAnimationActive={ANIM}>
                        {topics.map((t, i) => (
                          <Cell key={t.label} fill={IOS[i]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[17px] font-semibold">{TOTAL.toLocaleString('tr-TR')}</div>
                </div>
                <div className="flex flex-wrap justify-center gap-x-3 text-[11px] text-black/55">
                  {topics.map((t, i) => (
                    <span key={t.label} className="inline-flex items-center gap-1">
                      <i className="inline-block h-2 w-2 rounded-full" style={{ background: IOS[i] }} />
                      {t.label}
                    </span>
                  ))}
                </div>
              </Card>
            </div>
            <BlockTitle>Birimler</BlockTitle>
            <List strong inset>
              {departments.map((d, i) => (
                <ListItem
                  key={d.label}
                  title={d.label}
                  after={`${d.value} · %${Math.round((d.value / TOTAL) * 100)}`}
                  media={<span className="grid h-7 w-7 place-items-center rounded-md text-[13px] font-semibold text-white" style={{ background: i === 0 ? KU.red : KU.mute }}>{d.label[0]}</span>}
                />
              ))}
            </List>
          </Page>
        </App>
      </div>
    </div>
  );
}
