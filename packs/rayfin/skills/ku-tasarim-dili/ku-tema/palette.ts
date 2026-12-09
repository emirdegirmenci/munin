/**
 * KU (Koç Üniversitesi) pano renk belirteçleri. Bağımsız dosya: başka hiçbir şeye bağımlı değil,
 * kopyalanıp başka projeye taşınabilir. Kütüphane bağdaştırıcıları (recharts.ts, nivo.ts, ...) bunu okur.
 *
 * Kurallar
 * - Kategorik renkler SABİT sırayla verilir, döngüye girmez: 7'den fazla seri gerekiyorsa
 *   küçükleri "Diğer" (KU.na) altında toplayın.
 * - Durum renkleri (good / warn / critical) yalnız durum için; seri rengi olarak kullanılmaz.
 * - Açık zeminde turkuaz ve amber 3:1 kontrastın altında (2,15 ve 2,05): bu renklerde
 *   doğrudan etiket ya da tablo görünümü verin, ince çizgi olarak kullanmayın.
 */

export const KU = {
  red: '#a6192e', // çerçeve / marka
  redDeep: '#7e1022',
  ink: '#201f2b',
  mute: '#6b6a78',
  line: '#dcdce3',
  grid: '#ececf0',
  mist: '#f7f7f9',
  paper: '#ffffff',
  gold: '#83754e',
  na: '#b5b5c3', // bilinmeyen / belirtilmemiş
} as const;

/** Kategorik veri sırası (açık zemin). İlk 5 asıl palet; 6-7 yalnız gerektiğinde. */
export const KU_SERIES = ['#1b64be', '#1bc5bd', '#f2a600', '#6a4ce2', '#a6192e', '#83754e', '#0e3d7e'] as const;

/**
 * Koyu zemin (≈ #1a1a1f) için aynı sıranın açıklık ayarlı hali. validate_palette.js --mode dark ile
 * özgün 5 rengin 3'ü açıklık bandı dışında, mavi ve kırmızı 3:1 altında kaldığı için hepsi ayarlandı:
 * mavi ve kırmızı açıldı, turkuaz ve amber hafif koyultuldu, mor açıldı. Ton (hue) aynı.
 */
export const KU_SERIES_DARK = ['#3f86e0', '#16a8a2', '#d18f00', '#8a6ff0', '#e04a5e', '#a8996e', '#5b8fd6'] as const;

/** Sıralı mavi, 7 adım (açık → koyu). En açık adım zeminden ayrışsın diye boş hücrede KU.grid kullanın. */
export const KU_SEQ = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'] as const;

/** Iraksak: kırmızı ↔ nötr ↔ mavi. */
export const KU_DIV = ['#a6192e', '#f2f2f5', '#1b64be'] as const;

export const KU_STATUS = { good: '#2e8540', warn: '#f2a600', critical: '#a6192e' } as const;

export const KU_FONT = "'Segoe UI', -apple-system, 'SF Pro Text', Calibri, Arial, sans-serif";

/** Kategorik renk: i'inci seri. 7'yi aşarsa KU.na döner (döngü yok). */
export function kuSeries(i: number, dark = false): string {
  const p = dark ? KU_SERIES_DARK : KU_SERIES;
  return p[i] ?? KU.na;
}

/** 0..max değerini 7 adımlı sıralı maviye eşler (0 → KU.grid). */
export function kuSeq(v: number, max: number): string {
  if (v <= 0 || max <= 0) return KU.grid;
  const i = Math.min(KU_SEQ.length - 1, Math.floor((v / max) * KU_SEQ.length));
  return KU_SEQ[Math.max(0, i)];
}

/** İki hex rengi t oranında karıştırır (0 = a, 1 = b). Ton tablosu üretmek için. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** Bir renkten 10 tonluk tablo (0 en açık, 9 en koyu, 6 ≈ asıl renk). Mantine/HeroUI gibi ton isteyenler için. */
export function shades(base: string): [string, string, string, string, string, string, string, string, string, string] {
  const t = [0.92, 0.82, 0.66, 0.48, 0.3, 0.14, 0, -0.18, -0.34, -0.5];
  return t.map((k) => (k >= 0 ? mix(base, '#ffffff', k) : mix(base, '#000000', -k))) as ReturnType<typeof shades>;
}
