import type { ReactNode } from 'react';
import { KPI_LIST, SUBTITLE, TITLE } from './data';
import './shell.css';

/**
 * Kendi kart/düzen bileşeni olmayan grafik kütüphaneleri (Recharts düz, ECharts, Nivo, visx, Chart.js)
 * için ortak, nötr pano iskeleti. Grafiklerin kendisi her demoda o kütüphaneyle çizilir.
 */
export function Shell({
  theme,
  lib,
  monthly,
  donut,
  dept,
  trend,
  extra,
  titles = {},
}: {
  theme: string;
  lib: string;
  monthly: ReactNode;
  donut: ReactNode;
  dept: ReactNode;
  trend: ReactNode;
  extra?: ReactNode;
  titles?: Partial<Record<'monthly' | 'donut' | 'dept' | 'trend' | 'extra', string>>;
}) {
  const t = {
    monthly: 'Aylık duyuru · kanala göre',
    donut: 'Konu dağılımı',
    dept: 'Birimlere göre duyuru',
    trend: 'Haftalık eğilim',
    extra: 'Gün × saat yoğunluğu',
    ...titles,
  };
  return (
    <div className={`sh ${theme}`}>
      <header className="sh-head">
        <div>
          <h1>{TITLE}</h1>
          <p>{SUBTITLE}</p>
        </div>
        <span className="sh-lib">{lib}</span>
      </header>
      <section className="sh-kpis">
        {KPI_LIST.map((k) => (
          <div key={k.key} className="sh-card sh-kpi">
            <div className="k">{k.label}</div>
            <div className="v">{k.value}</div>
            <div className="n">{k.note}</div>
          </div>
        ))}
      </section>
      <section className="sh-row sh-r1">
        <div className="sh-card">
          <h3>{t.monthly}</h3>
          <div className="sh-chart">{monthly}</div>
        </div>
        <div className="sh-card">
          <h3>{t.donut}</h3>
          <div className="sh-chart">{donut}</div>
        </div>
      </section>
      <section className={`sh-row ${extra ? 'sh-r3' : 'sh-r2'}`}>
        <div className="sh-card">
          <h3>{t.dept}</h3>
          <div className="sh-chart">{dept}</div>
        </div>
        <div className="sh-card">
          <h3>{t.trend}</h3>
          <div className="sh-chart">{trend}</div>
        </div>
        {extra && (
          <div className="sh-card">
            <h3>{t.extra}</h3>
            <div className="sh-chart">{extra}</div>
          </div>
        )}
      </section>
    </div>
  );
}
