const q = new URLSearchParams(window.location.search);
/** ?thumb=1 : galeri küçük resmi (iframe içinde). */
export const THUMB = q.has('thumb');
/** ?shot=1 : ekran görüntüsü modu; animasyonlar kapalı, galeri düğmeleri gizli. */
export const SHOT = q.has('shot') || THUMB;
/** Kütüphanelerin animasyon bayrağı için. */
export const ANIM = !SHOT;
