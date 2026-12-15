/**
 * rayfin-yonetim kiti — Yönetim › Yöneticiler. Sahipler (YONETIM_SAHIPLERI secret'ı) e-posta girerek yönetici ekler/kaldırır;
 * diğer yöneticiler listeyi yalnız görür. Yetki ve alan adı kontrolü sunucuda; her işlem AdminAudits'e yazılır. Elle değiştirme.
 */
import { useState } from 'react';

import { hataMetni, kitFonksiyon } from './api';

export interface YoneticiSatiri {
  email: string;
  status: string;
  added_by: string;
  added_at: string;
  changed_by: string;
  changed_at: string;
}

const tarih = (v: string) => (v ? new Date(v).toLocaleString('tr-TR') : '—');

export function Yoneticiler({ liste, sahip, sahipSayisi, degisti }: { liste: YoneticiSatiri[]; sahip: boolean; sahipSayisi: number; degisti: () => void }) {
  const [eposta, setEposta] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [mesgul, setMesgul] = useState(false);

  async function calistir(ad: 'yoneticiEkle' | 'yoneticiKaldir', e: string) {
    setMesgul(true);
    setMsg(null);
    try {
      const r = await kitFonksiyon<string>(ad, { email: e });
      setMsg(ad === 'yoneticiEkle' ? `${r} yönetici olarak eklendi. Paneli bir sonraki girişinde görür.` : `${r} yöneticilikten çıkarıldı.`);
      setEposta('');
      degisti();
    } catch (err) {
      setMsg(hataMetni(err));
    } finally {
      setMesgul(false);
    }
  }

  const aktif = liste.filter((y) => y.status === 'aktif');
  return (
    <div className="ys-kart">
      <h3>Yöneticiler</h3>
      <p className="ys-not">
        Bu sekmeyi {sahipSayisi} uygulama sahibi ve aşağıdaki {aktif.length} yönetici görür. Sahipler Fabric'teki YONETIM_SAHIPLERI ayarından gelir,
        buradan değiştirilemez. {sahip ? 'Yönetici ekleyip kaldırabilirsiniz.' : 'Ekleme ve kaldırma yalnız sahiplere açık.'}
      </p>
      {sahip && (
        <form
          className="ys-satir"
          onSubmit={(e) => {
            e.preventDefault();
            if (eposta.trim()) void calistir('yoneticiEkle', eposta.trim());
          }}
        >
          <input className="ys-girdi" type="email" placeholder="kurum e-postası" value={eposta} onChange={(e) => setEposta(e.target.value)} aria-label="Yönetici e-postası" />
          <button className="ys-btn ana" disabled={mesgul || !eposta.trim()} type="submit">
            Yönetici ekle
          </button>
        </form>
      )}
      {msg && <p className="ys-not" style={{ marginTop: 6 }}>{msg}</p>}
      <div className="ys-kaydir" style={{ maxHeight: 280, marginTop: 10 }}>
        <table className="ys-tbl">
          <thead>
            <tr>
              <th>E-posta</th>
              <th>Durum</th>
              <th>Ekleyen</th>
              <th>Son değişiklik</th>
              {sahip && <th />}
            </tr>
          </thead>
          <tbody>
            {liste.length === 0 && (
              <tr>
                <td colSpan={sahip ? 5 : 4} className="ys-not">
                  Panelden eklenmiş yönetici yok.
                </td>
              </tr>
            )}
            {liste.map((y) => (
              <tr key={y.email}>
                <td>{y.email}</td>
                <td>{y.status === 'aktif' ? 'Aktif' : 'Kaldırıldı'}</td>
                <td>
                  {y.added_by} · {tarih(y.added_at)}
                </td>
                <td>
                  {y.changed_by} · {tarih(y.changed_at)}
                </td>
                {sahip && (
                  <td>
                    {y.status === 'aktif' ? (
                      <button className="ys-btn" disabled={mesgul} onClick={() => void calistir('yoneticiKaldir', y.email)}>
                        Kaldır
                      </button>
                    ) : (
                      <button className="ys-btn" disabled={mesgul} onClick={() => void calistir('yoneticiEkle', y.email)}>
                        Yeniden ekle
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
