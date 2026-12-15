/**
 * rayfin-yonetim kiti — kullanım kaydı: oturum, sayfa görüntüleme, filtre, asistan açma. Olaylar tarayıcıda biriktirilir,
 * yalnız olay varken 15 sn'de bir (ya da sekme gizlenince) toplu gönderilir; boşta veritabanı uyandırılmaz.
 * Kimlik sunucuda doğrulanmış token'dan alınır; buradan e-posta gönderilmez. Hata olursa sessizce düşer. Elle değiştirme.
 */
import { useEffect } from 'react';

import { kitFonksiyon } from './api';

export type OlayTuru = 'session_start' | 'page_view' | 'filter' | 'chat_open' | 'chat_new' | 'action';

interface Olay {
  kind: OlayTuru;
  page: string;
  detail: string;
  at: string;
}

const OTURUM = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const tampon: Olay[] = [];
let zamanlayici: number | null = null;

function tarayici(): string {
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return 'Edge';
  if (/Chrome\//.test(ua)) return 'Chrome';
  if (/Firefox\//.test(ua)) return 'Firefox';
  if (/Safari\//.test(ua)) return 'Safari';
  return 'Diğer';
}

export async function gonder(): Promise<void> {
  if (!tampon.length) return;
  const events = tampon.splice(0, 50);
  try {
    await kitFonksiyon('logEvents', { events, sessionId: OTURUM, screenW: window.innerWidth, browser: tarayici() }, 20_000);
  } catch {
    /* kullanım istatistiği kaybı kabul edilebilir */
  }
}

export function kullanimBaslat() {
  if (zamanlayici !== null) return;
  track('session_start', '', '');
  zamanlayici = window.setInterval(() => void gonder(), 15_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void gonder();
  });
}

export function track(kind: OlayTuru, page: string, detail: string) {
  tampon.push({ kind, page: page.slice(0, 64), detail: detail.slice(0, 256), at: new Date().toISOString() });
  if (tampon.length >= 30) void gonder();
}

/**
 * Uygulama kabuğunda bir kez: oturumu başlatır, açık sayfa her değiştiğinde page_view yazar.
 * hazir=false iken (yetki kararı henüz gelmedi; yönetici #/yonetim açarken bir an varsayılan sayfa görünür) yazmaz.
 */
export function useKullanimKaydi(sayfa: string, hazir = true) {
  useEffect(() => {
    kullanimBaslat();
  }, []);
  useEffect(() => {
    if (hazir) track('page_view', sayfa, '');
  }, [sayfa, hazir]);
}

/** Test için. */
export function tamponuAl(): Olay[] {
  return tampon;
}
