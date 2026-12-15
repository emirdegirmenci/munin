/**
 * rayfin-yonetim kiti — yetki, doğrulama ve kayıt temizliği (bağımlılıksız, saf fonksiyonlar).
 * Bu dosya kit.py ile kurulur; elle değiştirme (kit.py kontrol farkı yakalar). Kaynak: Munin packs/rayfin/skills/rayfin-yonetim.
 *
 * Yetki modeli (fail-closed):
 * - Kimlik: yalnız sunucuda doğrulanmış token'daki e-posta (ctx.getClaims().email). İstemcinin gönderdiği e-postaya güvenilmez.
 * - Sahip: Fabric secret YONETIM_SAHIPLERI (virgül/noktalı virgül/satır ile ayrık e-postalar). Kodda ve depoda e-posta yok.
 * - Yönetici: sahipler + AdminUsers tablosunda durumu 'aktif' olanlar. Yönetici ekleme/kaldırma yalnız sahiplere açık.
 * - Karar verilemezse (e-posta yok, secret okunamadı, SQL hatası) reddedilir.
 */

export interface KitKimlikCtx {
  user?: { id?: string } | null;
  getClaims?: () => { email?: unknown };
  Secrets?: unknown;
}

export class YetkiHatasi extends Error {
  constructor(
    message: string,
    readonly kod: 401 | 403,
  ) {
    super(message);
    this.name = 'YetkiHatasi';
  }
}

const EPOSTA_RE = /^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/;

/** Küçük harfe indirip biçimi doğrular; geçersizse null. */
export function epostaNormal(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const e = v.trim().toLowerCase();
  return EPOSTA_RE.test(e) ? e : null;
}

export const alanAdi = (e: string) => e.slice(e.indexOf('@') + 1);

/** Giriş zorunlu: ctx.user.id yoksa 401. */
export function girisGerekli(ctx: KitKimlikCtx): string {
  const id = ctx.user?.id;
  if (typeof id !== 'string' || !id) throw new YetkiHatasi('Giriş gerekli', 401);
  return id;
}

/** Doğrulanmış e-posta; alınamazsa null (çağıran karar verir: yetki işlerinde reddet). */
export function dogrulanmisEposta(ctx: KitKimlikCtx): string | null {
  try {
    return epostaNormal(ctx.getClaims?.().email);
  } catch {
    return null;
  }
}

/** YONETIM_SAHIPLERI secret'ını okur; yoksa ya da okunamazsa boş liste (sahip yok = kimse yönetici ekleyemez). */
export function sahipListesi(ctx: KitKimlikCtx): Set<string> {
  let ham = '';
  try {
    ham = String((ctx.Secrets as Record<string, unknown> | undefined)?.YONETIM_SAHIPLERI ?? '');
  } catch {
    ham = '';
  }
  return sahipleriAyristir(ham);
}

export function sahipleriAyristir(ham: string): Set<string> {
  const s = new Set<string>();
  for (const p of ham.split(/[,;\s]+/)) {
    const e = epostaNormal(p);
    if (e) s.add(e);
  }
  return s;
}

export interface YetkiDurumu {
  email: string;
  sahip: boolean;
  yonetici: boolean;
}

/** Saf karar: e-posta + sahip listesi + tablodaki aktif kayıt. */
export function yetkiKarari(email: string | null, sahipler: Set<string>, tablodaAktif: boolean): YetkiDurumu {
  if (!email) return { email: '', sahip: false, yonetici: false };
  const sahip = sahipler.has(email);
  return { email, sahip, yonetici: sahip || tablodaAktif };
}

/** Yönetim ayarları: ad → doğrulayıcı. Bilinmeyen ad reddedilir. */
const AYARLAR: Record<string, (v: number) => boolean> = {
  monthly_budget_usd: (v) => v >= 0 && v <= 100,
  daily_limit: (v) => Number.isInteger(v) && v >= 1 && v <= 1000,
};

export function ayarDogrula(ad: unknown, deger: unknown): { ad: string; deger: string } {
  if (typeof ad !== 'string' || !(ad in AYARLAR)) throw new YetkiHatasi('Bilinmeyen ayar', 403);
  const n = Number(typeof deger === 'string' ? deger.replace(',', '.') : deger);
  if (!Number.isFinite(n) || !AYARLAR[ad](n)) throw new Error('Değer izin verilen aralıkta değil');
  return { ad, deger: String(n) };
}

// ------------------------------------------------------------------ kullanım olayları

export const OLAY_TURLERI = ['session_start', 'page_view', 'filter', 'chat_open', 'chat_new', 'action'] as const;
export type OlayTuru = (typeof OLAY_TURLERI)[number];

export interface KitOlayGirdi {
  kind?: unknown;
  page?: unknown;
  detail?: unknown;
  at?: unknown;
}

export interface KitOlay {
  kind: OlayTuru;
  page: string;
  detail: string;
  at: Date;
}

const metin = (v: unknown, n: number) =>
  String(v ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .slice(0, n);

/** İstemciden gelen olayları süzer: bilinmeyen tür atılır, en çok 50 olay, metinler kısaltılır, saat ±1 saat dışındaysa sunucu saati. */
export function olaylariTemizle(girdi: unknown, simdi = new Date()): KitOlay[] {
  const liste = Array.isArray(girdi) ? girdi : [];
  const out: KitOlay[] = [];
  for (const e of liste as KitOlayGirdi[]) {
    if (!e || typeof e !== 'object' || !(OLAY_TURLERI as readonly string[]).includes(String(e.kind))) continue;
    const t = new Date(String(e.at ?? ''));
    const at = isNaN(t.getTime()) || Math.abs(simdi.getTime() - t.getTime()) > 3_600_000 ? simdi : t;
    out.push({ kind: e.kind as OlayTuru, page: metin(e.page, 64), detail: metin(e.detail, 256), at });
    if (out.length >= 50) break;
  }
  return out;
}

export const sinirla = (v: unknown, min: number, max: number) => Math.max(min, Math.min(max, Math.round(Number(v) || 0)));
export { metin as kisalt };
