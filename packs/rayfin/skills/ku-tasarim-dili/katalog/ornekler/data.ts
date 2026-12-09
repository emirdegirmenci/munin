/**
 * Tüm varyantların paylaştığı UYDURMA veri seti: "Kurum içi duyurular".
 * Gerçek kişi, birim ya da kurum verisi içermez; sayılar elle uydurulmuştur.
 */

export const MONTHS = ['Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'] as const;

export const CHANNELS = [
  { key: 'eposta', label: 'E-posta' },
  { key: 'intranet', label: 'İntranet' },
  { key: 'mobil', label: 'Mobil uygulama' },
] as const;
export type ChannelKey = (typeof CHANNELS)[number]['key'];

const BY_CHANNEL: Record<ChannelKey, number[]> = {
  eposta: [142, 128, 119, 84, 76, 158, 171, 165, 149],
  intranet: [64, 61, 58, 41, 37, 72, 80, 77, 69],
  mobil: [22, 25, 27, 19, 18, 34, 41, 44, 47],
};

/** Ay başına kanal kırılımı: [{ ay: 'Nis', eposta: 142, intranet: 64, mobil: 22, toplam: 228 }, ...] */
export const monthly = MONTHS.map((ay, i) => ({
  ay,
  eposta: BY_CHANNEL.eposta[i],
  intranet: BY_CHANNEL.intranet[i],
  mobil: BY_CHANNEL.mobil[i],
  toplam: BY_CHANNEL.eposta[i] + BY_CHANNEL.intranet[i] + BY_CHANNEL.mobil[i],
}));

export const channelTotals = CHANNELS.map((c) => ({
  key: c.key,
  label: c.label,
  value: BY_CHANNEL[c.key].reduce((s, v) => s + v, 0),
}));

export const TOTAL = monthly.reduce((s, m) => s + m.toplam, 0);
export const WORKDAYS = 182;

/** Kurgusal birimler; toplamları TOTAL'e eşit. */
const DEPT_SHARE: [string, number][] = [
  ['Kurumsal İletişim', 0.27],
  ['İnsan Kaynakları', 0.21],
  ['Bilgi İşlem', 0.18],
  ['Öğrenci İşleri', 0.15],
  ['Mali İşler', 0.11],
  ['Güvenlik ve Sağlık', 0.08],
];
export const departments = (() => {
  const rows = DEPT_SHARE.map(([label, s]) => ({ label, value: Math.round(TOTAL * s) }));
  const diff = TOTAL - rows.reduce((s, r) => s + r.value, 0);
  rows[0].value += diff;
  return rows;
})();

const TOPIC_SHARE: [string, number][] = [
  ['Etkinlik', 0.31],
  ['Bilgilendirme', 0.26],
  ['Sistem bakımı', 0.17],
  ['Eğitim', 0.15],
  ['Sağlık & güvenlik', 0.11],
];
export const topics = (() => {
  const rows = TOPIC_SHARE.map(([label, s]) => ({ label, value: Math.round(TOTAL * s) }));
  const diff = TOTAL - rows.reduce((s, r) => s + r.value, 0);
  rows[0].value += diff;
  return rows;
})();

/** Haftalık toplam (39 hafta), deterministik gürültüyle aylık toplamlardan türetildi. */
export const weekly = (() => {
  const out: { hafta: string; adet: number }[] = [];
  const start = new Date(2026, 3, 6); // 6 Nisan 2026, Pazartesi
  let seed = 7;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let w = 0; w < 39; w++) {
    const d = new Date(start.getTime() + w * 7 * 86400000);
    const mi = Math.min(8, Math.max(0, d.getMonth() - 3));
    const base = monthly[mi].toplam / 4.33;
    out.push({ hafta: `${d.getDate()} ${MONTHS[mi]}`, adet: Math.round(base * (0.82 + rnd() * 0.36)) });
  }
  return out;
})();

export const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'] as const;
export const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18] as const;
/** Gün × saat etkinlik ızgarası: heat[gün][saat] */
export const heat: number[][] = WEEKDAYS.map((_, d) =>
  HOURS.map((h) => {
    const morning = Math.exp(-((h - 10) ** 2) / 2.2) * 34;
    const afternoon = Math.exp(-((h - 14.5) ** 2) / 3) * 22;
    const dayF = [1.15, 1.05, 1.0, 0.92, 0.62][d];
    return Math.round((morning + afternoon + 3) * dayF + ((d * 7 + h) % 5));
  }),
);
export const heatMax = Math.max(...heat.flat());

export const kpis = {
  toplam: TOTAL,
  isGunuBasina: TOTAL / WORKDAYS,
  epostaPayi: channelTotals[0].value / TOTAL,
  tekrarOrani: 0.124,
};

export const KPI_LIST = [
  { key: 'toplam', label: 'Toplam duyuru', value: fmtInt(TOTAL), note: 'Nisan–Aralık 2026' },
  { key: 'gun', label: 'İş günü başına', value: fmt1(TOTAL / WORKDAYS), note: `${WORKDAYS} iş günü` },
  { key: 'pay', label: 'E-posta payı', value: `%${fmt1(kpis.epostaPayi * 100)}`, note: 'Tüm kanallar içinde' },
  { key: 'tekrar', label: 'Tekrar oranı', value: `%${fmt1(kpis.tekrarOrani * 100)}`, note: 'Aynı konuyla yeniden gönderim' },
];

export function fmtInt(v: number): string {
  return Math.round(v).toLocaleString('tr-TR');
}
export function fmt1(v: number): string {
  return v.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export const TITLE = 'Kurum içi duyurular';
export const SUBTITLE = 'Nisan–Aralık 2026 · örnek (uydurma) veri';
