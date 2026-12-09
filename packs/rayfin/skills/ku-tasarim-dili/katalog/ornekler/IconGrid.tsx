import type { ReactNode } from 'react';
import { KPI_LIST } from './data';
import './icons.css';

export const ICON_LABELS = ['Pano', 'Duyuru', 'E-posta', 'Takvim', 'Kullanıcılar', 'Grafik', 'Eğilim', 'Filtre', 'Ara', 'Bildirim', 'Ayarlar', 'İndir'];

/** 12 ikon × 3 boyut + varyant satırları + bağlam içinde küçük örnek. Tüm setler için aynı düzen. */
export function IconGrid({
  name,
  pkg,
  icons,
  variants,
  note,
}: {
  name: string;
  pkg: string;
  /** boyut -> ikon */
  icons: ((size: number) => ReactNode)[];
  variants: { label: string; icons: ReactNode[] }[];
  note: string;
}) {
  return (
    <div className="ic">
      <header>
        <h1>{name}</h1>
        <p>
          <code>{pkg}</code> · {note}
        </p>
      </header>
      <section className="ic-grid">
        {icons.map((f, i) => (
          <div key={ICON_LABELS[i]} className="ic-tile">
            <div className="ic-sizes">
              <span>{f(16)}</span>
              <span>{f(24)}</span>
              <span>{f(32)}</span>
            </div>
            <div className="ic-label">{ICON_LABELS[i]}</div>
          </div>
        ))}
      </section>
      <section className="ic-variants">
        {variants.map((v) => (
          <div key={v.label} className="ic-vrow">
            <span className="ic-vlabel">{v.label}</span>
            {v.icons.map((el, i) => (
              <span key={i} className="ic-v">
                {el}
              </span>
            ))}
          </div>
        ))}
      </section>
      <section className="ic-context">
        <nav>
          {[0, 1, 5, 3, 10].map((i, n) => (
            <span key={i} className={n === 0 ? 'on' : ''}>
              {icons[i](18)} {ICON_LABELS[i]}
            </span>
          ))}
        </nav>
        <div className="ic-kpis">
          {KPI_LIST.map((k, n) => (
            <div key={k.key}>
              <span className="ic-kpi-ic">{icons[[1, 3, 2, 6][n]](20)}</span>
              <div className="k">{k.label}</div>
              <div className="v">{k.value}</div>
            </div>
          ))}
        </div>
        <div className="ic-toolbar">
          <span>{icons[8](16)} Duyuru ara…</span>
          <button>{icons[7](16)} Filtre</button>
          <button>{icons[11](16)} Dışa aktar</button>
          <button aria-label="Bildirimler">{icons[9](16)}</button>
        </div>
      </section>
    </div>
  );
}
