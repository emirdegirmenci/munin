/**
 * rayfin-yonetim kiti — Yönetim › Veri kaynakları: verinin nereden geldiği, hangi model/tablo, ne zaman yenilendiği.
 * İçerik uygulamanın src/kitAyar.ts dosyasında (KAYNAKLAR); bu bileşen bütün uygulamalarda aynıdır. Elle değiştirme.
 */
import './kit.css';

export interface Kaynak {
  /** Panoda nerede (sayfa / bölüm) */
  ne: string;
  /** Semantik model, tablo, dosya adları */
  tablolar: string[];
  /** Asıl kaynak sistem */
  kaynak: string;
  /** Ne zaman yenilenir */
  yenileme: string;
}

export interface VeriKaynaklari {
  akis: string[];
  satirlar: Kaynak[];
  not?: string;
}

export function Kaynaklar({ akis, satirlar, not }: { akis: string[]; satirlar: Kaynak[]; not?: string }) {
  return (
    <div className="ys-kart">
      <h3>Veri kaynakları</h3>
      <p className="ys-not">Panonun ve analiz asistanının kullandığı veri, nereden geldiği ve ne zaman yenilendiği.</p>
      <ol className="ys-akis">
        {akis.map((a, i) => (
          <li key={i}>{a}</li>
        ))}
      </ol>
      <div className="ys-kaydir" style={{ maxHeight: 'none' }}>
        <table className="ys-tbl">
          <thead>
            <tr>
              <th>Panoda</th>
              <th>Model / tablo</th>
              <th>Asıl kaynak</th>
              <th>Yenileme</th>
            </tr>
          </thead>
          <tbody>
            {satirlar.map((s) => (
              <tr key={s.ne}>
                <td>{s.ne}</td>
                <td>
                  {s.tablolar.map((t) => (
                    <code key={t} className="ys-kod">
                      {t}
                    </code>
                  ))}
                </td>
                <td>{s.kaynak}</td>
                <td>{s.yenileme}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {not && <p className="ys-not" style={{ marginTop: 8 }}>{not}</p>}
    </div>
  );
}
