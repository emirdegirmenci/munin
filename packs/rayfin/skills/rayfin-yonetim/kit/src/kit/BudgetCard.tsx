/**
 * rayfin-yonetim kiti — asistan bütçesi ve kişi başı günlük soru sınırı (yalnız asistanlı uygulamada gösterilir).
 * Kaydetme yonetimAyarKaydet fonksiyonundan geçer: sunucu yetkiyi ve aralığı denetler, eski/yeni değeri AdminAudits'e yazar.
 * askAnalyst her soruda bu değerleri sunucuda okur; bütçe dolunca model çağrılmaz. Elle değiştirme.
 */
import { useEffect, useState } from 'react';

import { hataMetni, kitFonksiyon } from './api';

const DEFAULTS = { monthly_budget_usd: '1', daily_limit: '50' } as const;
type Key = keyof typeof DEFAULTS;

export function BudgetCard({ monthSpentMicro, ayarlar, kaydedildi }: { monthSpentMicro: number; ayarlar: Record<string, string>; kaydedildi: () => void }) {
  const [form, setForm] = useState<Record<Key, string>>({ ...DEFAULTS });
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const kayitYok = !('monthly_budget_usd' in ayarlar) && !('daily_limit' in ayarlar);

  useEffect(() => {
    const f: Record<Key, string> = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS) as Key[]) if (ayarlar[k] != null) f[k] = ayarlar[k];
    setForm(f);
  }, [ayarlar]);

  const budget = Number(form.monthly_budget_usd) || 0;
  const spent = monthSpentMicro / 1e6;
  const now = new Date();
  const daysInMonth = new Date(now.getUTCFullYear(), now.getUTCMonth() + 1, 0).getDate();
  const forecast = now.getUTCDate() ? (spent / now.getUTCDate()) * daysInMonth : spent;
  const pct = budget > 0 ? Math.min(100, (spent / budget) * 100) : 100;
  const tone = pct >= 100 ? 'var(--a-red)' : pct >= 80 ? 'var(--uyari)' : 'var(--a-ok)';
  const fmt = (v: number) => `$${v.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  async function save() {
    const b = Number(form.monthly_budget_usd);
    const d = Number(form.daily_limit);
    if (!Number.isFinite(b) || b < 0 || b > 100) return setMsg('Aylık bütçe 0 ile 100 USD arasında olmalı.');
    if (!Number.isInteger(d) || d < 1 || d > 1000) return setMsg('Günlük sınır 1 ile 1.000 arasında tam sayı olmalı.');
    setSaving(true);
    setMsg(null);
    try {
      await kitFonksiyon('yonetimAyarKaydet', { ad: 'monthly_budget_usd', deger: String(b) });
      await kitFonksiyon('yonetimAyarKaydet', { ad: 'daily_limit', deger: String(d) });
      setMsg('Kaydedildi. Yeni değerler bir sonraki sorudan itibaren geçerli.');
      kaydedildi();
    } catch (e) {
      setMsg(`Kaydedilemedi: ${hataMetni(e)}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ys-kart">
      <div className="ys-ust">
        <div>
          <h3>Asistan bütçesi</h3>
          <p className="ys-not">Bütçe dolunca asistan o ay için yeni soru almaz. Sınırlar sunucuda uygulanır.</p>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 12, margin: '6px 0 10px' }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--a-mute)' }}>Bu ay harcanan</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{fmt(spent)}</div>
        </div>
        <div>
          <div style={{ fontSize: 12, color: 'var(--a-mute)' }}>Kalan</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{fmt(Math.max(0, budget - spent))}</div>
        </div>
        <div>
          <div style={{ fontSize: 12, color: 'var(--a-mute)' }}>Ay sonu tahmini</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{fmt(forecast)}</div>
        </div>
        <div>
          <div style={{ fontSize: 12, color: 'var(--a-mute)' }}>Kullanım</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>%{pct.toFixed(0)}</div>
        </div>
      </div>
      <div className="ys-cubuk">
        <div style={{ width: `${pct}%`, background: tone }} />
      </div>
      {pct >= 80 && (
        <div className="ys-not" style={{ color: 'var(--a-red-deep)', marginTop: 6 }}>
          {pct >= 100 ? 'Bütçe doldu: asistan bu ay yeni soru almıyor.' : 'Uyarı: bütçenin %80’i kullanıldı.'}
        </div>
      )}
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-end', flexWrap: 'wrap', marginTop: 14 }}>
        <label className="ys-etiket">
          Aylık bütçe (USD)
          <input
            className="ys-girdi"
            type="number"
            min={0}
            step="1"
            value={form.monthly_budget_usd}
            onChange={(e) => setForm((f) => ({ ...f, monthly_budget_usd: e.target.value }))}
          />
        </label>
        <label className="ys-etiket">
          Kişi başı günlük soru sınırı
          <input
            className="ys-girdi"
            type="number"
            min={1}
            step="1"
            value={form.daily_limit}
            onChange={(e) => setForm((f) => ({ ...f, daily_limit: e.target.value }))}
          />
        </label>
        <button className="ys-btn ana" disabled={saving} onClick={() => void save()}>
          {saving ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
        {msg && <span className="ys-not">{msg}</span>}
      </div>
      {kayitYok && <div className="ys-not" style={{ marginTop: 8 }}>Henüz kayıtlı ayar yok; varsayılanlar ($1, günde 50 soru) geçerli.</div>}
    </div>
  );
}
