import '../ku/dashboard.css';
import { KU, KU_SERIES } from '../../ku-tema/palette';
import { DailyLine, HBarList, Heatmap, ShareStrip, StackedColumns, TooltipLayer } from '../../kutuphane/charts';
import { Sparkline } from '../../kutuphane/chartsExtra';
import { CHANNELS, HOURS, KPI_LIST, MONTHS, SUBTITLE, TITLE, TOTAL, WEEKDAYS, channelTotals, departments, heat, monthly, topics, weekly } from './data';

// KU veri renkleri
const CH_COLOR = KU_SERIES.slice(0, 3);
const TOPIC_COLOR = KU_SERIES.slice(0, 5);
const series = CHANNELS.map((c, i) => ({ key: c.key, label: c.label, color: CH_COLOR[i] }));
const none = new Set<string>();
const noop = () => undefined;

/** Haftalık toplamdan günlük seri (hafta sonu 0) + 7 günlük ortalama; DailyLine bunu bekliyor. */
const daily = (() => {
  const out: { date: string; count: number; avg7: number }[] = [];
  const start = new Date(2026, 3, 6);
  for (let i = 0; i < weekly.length * 7; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const dow = (d.getDay() + 6) % 7;
    const w = weekly[Math.floor(i / 7)].adet;
    const count = dow > 4 ? 0 : Math.round((w / 5) * (0.75 + ((i * 37) % 11) / 20));
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    out.push({ date: iso, count, avg7: 0 });
  }
  out.forEach((p, i) => {
    const win = out.slice(Math.max(0, i - 6), i + 1);
    p.avg7 = win.reduce((s, x) => s + x.count, 0) / win.length;
  });
  return out.filter((p) => p.date < '2027-01-01');
})();

const spark: Record<string, number[]> = {
  toplam: monthly.map((m) => m.toplam),
  gun: monthly.map((m) => m.toplam / 21),
  pay: monthly.map((m) => m.eposta / m.toplam),
  tekrar: [0.15, 0.14, 0.13, 0.12, 0.13, 0.12, 0.11, 0.12, 0.12],
};

export default function KuKurumsal() {
  return (
    <div className="dash">
      <aside className="dash-rail">
        <div className="rail-title" style={{ marginTop: 6 }}>
          Duyuru panosu
          <div style={{ fontWeight: 400, fontSize: 12.5, opacity: 0.8, marginTop: 4 }}>Kurumsal görünüm</div>
        </div>
        <nav>
          {['Genel bakış', 'Kanal', 'Konu', 'Birim', 'Zaman'].map((n, i) => (
            <a key={n} className={i === 0 ? 'cur' : ''} href="#" onClick={(e) => e.preventDefault()}>
              {n}
            </a>
          ))}
        </nav>
      </aside>
      <main className="dash-main">
        <div className="dash-head" style={{ paddingTop: 22, paddingBottom: 12 }}>
          <div>
            <h1 style={{ fontSize: 26 }}>{TITLE}</h1>
            <p>{SUBTITLE}</p>
          </div>
        </div>
        <section className="sec" style={{ marginBottom: 14 }}>
          <div className="kpis">
            {KPI_LIST.map((k) => (
              <div key={k.key} className="kpi">
                <div className="k">{k.label}</div>
                <div className="v">{k.value}</div>
                <div className="d">{k.note}</div>
                <Sparkline values={spark[k.key]} labels={[...MONTHS]} format={(v) => v.toFixed(2)} />
              </div>
            ))}
          </div>
        </section>
        <section className="sec" style={{ marginBottom: 14 }}>
          <div className="grid g-21">
            <div className="card">
              <h3>Aylık duyuru sayısı</h3>
              <div className="cap">Kanala göre yığılmış</div>
              <StackedColumns
                categories={monthly.map((m) => ({ key: m.ay, label: m.ay }))}
                series={series}
                values={(cat, ser) => {
                  const row = monthly.find((m) => m.ay === cat)!;
                  return row[ser as 'eposta' | 'intranet' | 'mobil'];
                }}
                selected={none}
                onSelect={noop}
                height={196}
              />
            </div>
            <div className="card">
              <h3>Kanal</h3>
              <div style={{ height: 10 }} />
              <ShareStrip withCount parts={channelTotals.map((c, i) => ({ label: c.label, value: c.value, color: CH_COLOR[i] }))} />
              <h3 style={{ marginTop: 22 }}>Konu</h3>
              <div style={{ height: 10 }} />
              <ShareStrip parts={topics.map((t, i) => ({ label: t.label, value: t.value, color: TOPIC_COLOR[i] }))} />
            </div>
          </div>
        </section>
        <section className="sec" style={{ marginBottom: 0 }}>
          <div className="grid g3">
            <div className="card">
              <h3>En çok gönderen birimler</h3>
              <div style={{ height: 10 }} />
              <HBarList
                items={departments.map((d) => ({ key: d.label, label: d.label, parts: [{ value: d.value, color: KU.red, label: 'Duyuru' }] }))}
                selected={none}
                onSelect={noop}
                total={TOTAL}
              />
            </div>
            <div className="card">
              <h3>Günlük duyuru</h3>
              <div className="cap">Çubuk: gün · çizgi: 7 günlük ortalama</div>
              <DailyLine data={daily} />
            </div>
            <div className="card">
              <h3>Gün × saat</h3>
              <div className="cap">Koyu = daha çok duyuru</div>
              <Heatmap rows={[...WEEKDAYS]} cols={[...HOURS]} value={(r, h) => heat[r][HOURS.indexOf(h as (typeof HOURS)[number])]} selected={none} onSelect={noop} />
            </div>
          </div>
        </section>
      </main>
      <TooltipLayer />
    </div>
  );
}
