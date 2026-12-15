/**
 * rayfin-yonetim kiti — Yönetim paneli: kullanım (kim, hangi sayfaya, kaç kez), asistan (sorular, maliyet, bütçe),
 * yöneticiler, veri kaynakları ve denetim kaydı. Bütün veri yonetimVerisi fonksiyonundan gelir; sunucu her istekte
 * yetkiyi doğrulanmış e-postayla denetler. Uygulamaya özgü içerik yalnız props'ta (src/kitAyar.ts). Elle değiştirme.
 */
import { Fragment, useEffect, useMemo, useState } from 'react';

import { hataMetni, kitFonksiyon } from './api';
import { BudgetCard } from './BudgetCard';
import { Kaynaklar, type VeriKaynaklari } from './Kaynaklar';
import { Yoneticiler, type YoneticiSatiri } from './Yoneticiler';

import './kit.css';

interface Soru {
  askedAt: string;
  user_id: string;
  email: string;
  question: string;
  answer: string;
  filters: string;
  prompt_tokens: number;
  cached_tokens: number;
  output_tokens: number;
  thinking_tokens: number;
  total_tokens: number;
  cost_micro_usd: number;
  tool_calls: number;
  latency_ms: number;
  status: string;
  error: string;
}

export interface YonetimVerisi {
  durum: { email: string; sahip: boolean; yonetici: boolean };
  gun: number;
  ayarlar: Record<string, string>;
  sahipSayisi: number;
  yoneticiler: YoneticiSatiri[];
  sayfalar: { page: string; goruntuleme: number; kisi: number; son: string }[];
  kisiler: { email: string; user_id: string; oturum: number; goruntuleme: number; filtre: number; son: string; sayfalar: string }[];
  gunluk: { gun: string; kisi: number; oturum: number; goruntuleme: number }[];
  sonOlaylar: { at: string; email: string; kind: string; page: string; detail: string }[];
  sorular: Soru[];
  denetim: { at: string; actor: string; action: string; target: string; old_value: string; new_value: string }[];
}

export interface YonetimProps {
  /** Asistan kurulu mu (kit.py kur --chatbot). Değilse Asistan bölümü gösterilmez. */
  chatbot: boolean;
  kaynaklar: VeriKaynaklari;
  /** Sayfa kimliği → görünen ad (kullanım tablolarında). */
  sayfaAdlari?: Record<string, string>;
}

const usd = (micro: number, d = 2) => `$${(micro / 1e6).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const tam = (v: number) => v.toLocaleString('tr-TR');
const zaman = (v: string) => (v ? new Date(v).toLocaleString('tr-TR') : '—');
const DURUM: Record<string, string> = { ok: 'Tamam', limit: 'Günlük sınır', budget: 'Bütçe doldu', error: 'Hata' };
const OLAY: Record<string, string> = {
  session_start: 'Oturum açtı',
  page_view: 'Sayfa',
  filter: 'Filtre',
  chat_open: 'Asistanı açtı',
  chat_new: 'Yeni sohbet',
  action: 'İşlem',
};
const ISLEM: Record<string, string> = { ayar: 'Ayar', yonetici_ekle: 'Yönetici ekledi', yonetici_kaldir: 'Yönetici kaldırdı' };
const GUNLER = [7, 30, 90, 365];

function Kpi({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="ys-kpi">
      <div className="k">{label}</div>
      <div className="v">{value}</div>
      {detail && <div className="d">{detail}</div>}
    </div>
  );
}

type Bolum = 'kullanim' | 'asistan' | 'yoneticiler' | 'kaynaklar' | 'denetim';

export function Yonetim({ chatbot, kaynaklar, sayfaAdlari = {} }: YonetimProps) {
  const [v, setV] = useState<YonetimVerisi | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [gun, setGun] = useState(30);
  const [yenile, setYenile] = useState(0);
  const [bolum, setBolum] = useState<Bolum>('kullanim');

  useEffect(() => {
    let canli = true;
    setHata(null);
    kitFonksiyon<string | YonetimVerisi>('yonetimVerisi', { gun }, 60_000)
      // Sunucu JSON metni döner; Rayfin istemcisi JSON'a benzeyen çıktıyı kendisi nesneye çevirebilir: ikisi de kabul.
      .then((s) => canli && setV(typeof s === 'string' ? (JSON.parse(s) as YonetimVerisi) : s))
      .catch((e) => canli && setHata(hataMetni(e)));
    return () => {
      canli = false;
    };
  }, [gun, yenile]);

  const bolumler: { id: Bolum; ad: string }[] = [
    { id: 'kullanim', ad: 'Kullanım' },
    ...(chatbot ? [{ id: 'asistan' as const, ad: 'Asistan' }] : []),
    { id: 'yoneticiler', ad: 'Yöneticiler' },
    { id: 'kaynaklar', ad: 'Veri kaynakları' },
    { id: 'denetim', ad: 'Denetim kaydı' },
  ];

  if (hata)
    return (
      <div className="ys-kart">
        <h3>Yönetim verisi okunamadı</h3>
        <p className="ys-not">{hata}</p>
        <button className="ys-btn" onClick={() => setYenile((x) => x + 1)}>
          Tekrar dene
        </button>
      </div>
    );
  if (!v) return <div className="ys-kart">Yükleniyor…</div>;

  return (
    <div className="ys">
      <div className="ys-ust">
        <div className="ys-segment" role="tablist" aria-label="Yönetim bölümleri">
          {bolumler.map((b) => (
            <button key={b.id} role="tab" aria-selected={bolum === b.id} className={bolum === b.id ? 'secili' : ''} onClick={() => setBolum(b.id)}>
              {b.ad}
            </button>
          ))}
        </div>
        <div className="ys-satir">
          {(bolum === 'kullanim' || bolum === 'asistan') && (
            <select className="ys-girdi" aria-label="Dönem" value={gun} onChange={(e) => setGun(Number(e.target.value))}>
              {GUNLER.map((g) => (
                <option key={g} value={g}>
                  Son {g} gün
                </option>
              ))}
            </select>
          )}
          <button className="ys-btn" onClick={() => setYenile((x) => x + 1)}>
            Yenile
          </button>
        </div>
      </div>
      {bolum === 'kullanim' && <Kullanim v={v} adlar={sayfaAdlari} />}
      {bolum === 'asistan' && chatbot && <Asistan v={v} yenile={() => setYenile((x) => x + 1)} />}
      {bolum === 'yoneticiler' && (
        <Yoneticiler liste={v.yoneticiler} sahip={v.durum.sahip} sahipSayisi={v.sahipSayisi} degisti={() => setYenile((x) => x + 1)} />
      )}
      {bolum === 'kaynaklar' && <Kaynaklar akis={kaynaklar.akis} satirlar={kaynaklar.satirlar} not={kaynaklar.not} />}
      {bolum === 'denetim' && <Denetim v={v} />}
    </div>
  );
}

function Kullanim({ v, adlar }: { v: YonetimVerisi; adlar: Record<string, string> }) {
  const ad = (p: string) => adlar[p] ?? (p || '—');
  const toplam = v.sayfalar.reduce((s, x) => s + x.goruntuleme, 0);
  const oturum = v.kisiler.reduce((s, x) => s + x.oturum, 0);
  const sayfaMetni = (s: string) =>
    s
      .split(' · ')
      .filter(Boolean)
      .map((x) => {
        const i = x.lastIndexOf(' ');
        return `${ad(x.slice(0, i))} ${x.slice(i + 1)}`;
      })
      .join(' · ');
  return (
    <>
      <div className="ys-kpis">
        <Kpi label="Kişi" value={tam(v.kisiler.length)} detail={`Son ${v.gun} gün`} />
        <Kpi label="Oturum" value={tam(oturum)} />
        <Kpi label="Sayfa görüntüleme" value={tam(toplam)} detail={v.kisiler.length ? `Kişi başı ${tam(Math.round(toplam / v.kisiler.length))}` : undefined} />
        <Kpi label="En çok açılan" value={v.sayfalar[0] ? ad(v.sayfalar[0].page) : '—'} detail={v.sayfalar[0] ? `${tam(v.sayfalar[0].goruntuleme)} kez` : undefined} />
      </div>
      <div className="ys-kart">
        <h3>Kim, hangi sayfaya, kaç kez</h3>
        <div className="ys-kaydir" style={{ maxHeight: 420 }}>
          <table className="ys-tbl">
            <thead>
              <tr>
                <th>Kişi</th>
                <th className="n">Oturum</th>
                <th className="n">Görüntüleme</th>
                <th className="n">Filtre</th>
                <th>Sayfalar</th>
                <th>Son giriş</th>
              </tr>
            </thead>
            <tbody>
              {v.kisiler.map((k) => (
                <tr key={k.user_id}>
                  <td>{k.email || `${k.user_id.slice(0, 8)}…`}</td>
                  <td className="n">{tam(k.oturum)}</td>
                  <td className="n">{tam(k.goruntuleme)}</td>
                  <td className="n">{tam(k.filtre)}</td>
                  <td className="soru">{sayfaMetni(k.sayfalar)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{zaman(k.son)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="ys-iki">
        <div className="ys-kart">
          <h3>Sayfalar</h3>
          <table className="ys-tbl">
            <thead>
              <tr>
                <th>Sayfa</th>
                <th className="n">Görüntüleme</th>
                <th className="n">Kişi</th>
              </tr>
            </thead>
            <tbody>
              {v.sayfalar.map((s) => (
                <tr key={s.page}>
                  <td>{ad(s.page)}</td>
                  <td className="n">{tam(s.goruntuleme)}</td>
                  <td className="n">{tam(s.kisi)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ys-kart">
          <h3>Günlük</h3>
          <div className="ys-kaydir" style={{ maxHeight: 320 }}>
            <table className="ys-tbl">
              <thead>
                <tr>
                  <th>Gün</th>
                  <th className="n">Kişi</th>
                  <th className="n">Oturum</th>
                  <th className="n">Görüntüleme</th>
                </tr>
              </thead>
              <tbody>
                {[...v.gunluk].reverse().map((g) => (
                  <tr key={g.gun}>
                    <td>{new Date(g.gun).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</td>
                    <td className="n">{tam(g.kisi)}</td>
                    <td className="n">{tam(g.oturum)}</td>
                    <td className="n">{tam(g.goruntuleme)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="ys-kart">
        <h3>Son hareketler</h3>
        <div className="ys-kaydir" style={{ maxHeight: 360 }}>
          <table className="ys-tbl">
            <thead>
              <tr>
                <th>Zaman</th>
                <th>Kişi</th>
                <th>Olay</th>
                <th>Sayfa</th>
                <th>Ayrıntı</th>
              </tr>
            </thead>
            <tbody>
              {v.sonOlaylar.map((o, i) => (
                <tr key={i}>
                  <td style={{ whiteSpace: 'nowrap' }}>{zaman(o.at)}</td>
                  <td>{o.email || '—'}</td>
                  <td>{OLAY[o.kind] ?? o.kind}</td>
                  <td>{o.page ? ad(o.page) : ''}</td>
                  <td className="soru">{o.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function Asistan({ v, yenile }: { v: YonetimVerisi; yenile: () => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const m = useMemo(() => {
    const sinir = Date.now() - v.gun * 86400000;
    const logs = v.sorular.filter((l) => new Date(l.askedAt).getTime() >= sinir);
    const asks = logs.filter((l) => l.status === 'ok' || l.status === 'error');
    const cost = asks.reduce((s, l) => s + l.cost_micro_usd, 0);
    const month = new Date().toISOString().slice(0, 7);
    const monthCost = v.sorular.filter((l) => l.askedAt.startsWith(month)).reduce((s, l) => s + l.cost_micro_usd, 0);
    const prompt = asks.reduce((s, l) => s + l.prompt_tokens, 0);
    const cached = asks.reduce((s, l) => s + l.cached_tokens, 0);
    const people = new Map<string, { email: string; asks: number; tokens: number; cost: number; last: string }>();
    for (const l of asks) {
      let p = people.get(l.user_id);
      if (!p) people.set(l.user_id, (p = { email: l.email, asks: 0, tokens: 0, cost: 0, last: '' }));
      if (l.email && !p.email) p.email = l.email;
      p.asks++;
      p.tokens += l.total_tokens;
      p.cost += l.cost_micro_usd;
      if (l.askedAt > p.last) p.last = l.askedAt;
    }
    return {
      logs,
      asks,
      cost,
      monthCost,
      prompt,
      cached,
      people: [...people.entries()].sort((a, b) => b[1].cost - a[1].cost),
      errors: logs.filter((l) => l.status === 'error').length,
      limits: logs.filter((l) => l.status === 'limit' || l.status === 'budget').length,
      avgLatency: asks.length ? asks.reduce((s, l) => s + l.latency_ms, 0) / asks.length : 0,
    };
  }, [v]);

  return (
    <>
      <p className="ys-not">
        Model: gemini-3.8-flash · Fiyat (1M token): girdi $0,75, önbellek ~$0,075, çıktı $3,75 — 1 Ocak 2027’den itibaren iki katı. Bütçe bu uygulamaya
        aittir. Kullanıcıya hata ayrıntısı gösterilmez; nedenler “Durum” sütununda.
      </p>
      <div className="ys-kpis">
        <Kpi label={`Harcama (son ${v.gun} gün)`} value={usd(m.cost)} detail={`Bu ay ${usd(m.monthCost)}`} />
        <Kpi label="Soru" value={tam(m.asks.length)} detail={`Soru başı ${usd(m.asks.length ? m.cost / m.asks.length : 0, 4)}`} />
        <Kpi label="Önbellek oranı" value={`%${m.prompt ? Math.round((m.cached / m.prompt) * 100) : 0}`} detail={`${tam(m.cached)} / ${tam(m.prompt)} girdi token`} />
        <Kpi label="Ortalama yanıt" value={`${(m.avgLatency / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sn`} detail={`${m.errors} hata · ${m.limits} sınır/bütçe engeli`} />
        <Kpi label="Soran kişi" value={tam(m.people.length)} />
      </div>
      <BudgetCard monthSpentMicro={m.monthCost} ayarlar={v.ayarlar} kaydedildi={yenile} />
      <div className="ys-kart">
        <h3>Kişi bazında</h3>
        <div className="ys-kaydir" style={{ maxHeight: 360 }}>
          <table className="ys-tbl">
            <thead>
              <tr>
                <th>Kişi</th>
                <th className="n">Soru</th>
                <th className="n">Token</th>
                <th className="n">Harcama</th>
                <th>Son soru</th>
              </tr>
            </thead>
            <tbody>
              {m.people.map(([id, p]) => (
                <tr key={id}>
                  <td>{p.email || `${id.slice(0, 8)}…`}</td>
                  <td className="n">{p.asks}</td>
                  <td className="n">{tam(p.tokens)}</td>
                  <td className="n">{usd(p.cost, 4)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{zaman(p.last)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="ys-kart">
        <h3>Sorular</h3>
        <p className="ys-not">Satıra tıklayınca yanıt açılır.</p>
        <div className="ys-kaydir">
          <table className="ys-tbl">
            <thead>
              <tr>
                <th>Zaman</th>
                <th>Kişi</th>
                <th>Soru</th>
                <th>Bağlam</th>
                <th className="n">Girdi</th>
                <th className="n">Önbellek</th>
                <th className="n">Çıktı+düşünme</th>
                <th className="n">Araç</th>
                <th className="n">Süre</th>
                <th className="n">Maliyet</th>
                <th>Durum</th>
              </tr>
            </thead>
            <tbody>
              {m.logs.slice(0, 300).map((l, i) => (
                <Fragment key={i}>
                  <tr className="tik" onClick={() => setOpen(open === i ? null : i)}>
                    <td style={{ whiteSpace: 'nowrap' }}>{zaman(l.askedAt)}</td>
                    <td>{l.email || `${l.user_id.slice(0, 8)}…`}</td>
                    <td className="soru">{l.question}</td>
                    <td style={{ fontSize: 12, color: 'var(--a-mute)' }}>{l.filters && l.filters !== '{}' ? l.filters : ''}</td>
                    <td className="n">{tam(l.prompt_tokens)}</td>
                    <td className="n">{tam(l.cached_tokens)}</td>
                    <td className="n">{tam(l.output_tokens + l.thinking_tokens)}</td>
                    <td className="n">{l.tool_calls}</td>
                    <td className="n">{(l.latency_ms / 1000).toFixed(1)} sn</td>
                    <td className="n">{usd(l.cost_micro_usd, 4)}</td>
                    <td title={l.error}>{DURUM[l.status] ?? l.status}</td>
                  </tr>
                  {open === i && (
                    <tr>
                      <td colSpan={11} className="yanit">
                        {l.answer || l.error || '—'}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function Denetim({ v }: { v: YonetimVerisi }) {
  return (
    <div className="ys-kart">
      <h3>Denetim kaydı</h3>
      <p className="ys-not">Yönetim işlemleri: kim, ne zaman, ne yaptı, eski ve yeni değer. Kayıtlar silinmez.</p>
      <div className="ys-kaydir" style={{ maxHeight: 480 }}>
        <table className="ys-tbl">
          <thead>
            <tr>
              <th>Zaman</th>
              <th>Kim</th>
              <th>İşlem</th>
              <th>Hedef</th>
              <th>Eski</th>
              <th>Yeni</th>
            </tr>
          </thead>
          <tbody>
            {v.denetim.length === 0 && (
              <tr>
                <td colSpan={6} className="ys-not">
                  Henüz kayıt yok.
                </td>
              </tr>
            )}
            {v.denetim.map((d, i) => (
              <tr key={i}>
                <td style={{ whiteSpace: 'nowrap' }}>{zaman(d.at)}</td>
                <td>{d.actor}</td>
                <td>{ISLEM[d.action] ?? d.action}</td>
                <td>{d.target}</td>
                <td>{d.old_value}</td>
                <td>{d.new_value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
