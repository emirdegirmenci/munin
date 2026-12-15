/**
 * rayfin-yonetim kiti — sunucu fonksiyonu çağrısı. Kit fonksiyonları uygulamanın types.ts'ine bağlı kalmasın diye adla çağrılır.
 * Elle değiştirme (kit.py kontrol).
 */
import { getRayfinClient } from '@/services/rayfinClient';

type KitFn = { invoke: (girdi: Record<string, unknown>, o?: { timeoutMs?: number }) => Promise<unknown> };

export async function kitFonksiyon<T>(ad: string, girdi: Record<string, unknown> = {}, timeoutMs = 30_000): Promise<T> {
  const fns = getRayfinClient().functions as unknown as Record<string, KitFn | undefined>;
  const f = fns[ad];
  if (!f) throw new Error(`Sunucu fonksiyonu bulunamadı: ${ad}`);
  return (await f.invoke(girdi, { timeoutMs })) as T;
}

/** Sunucunun kullanıcıya dönük mesajı (yetki, doğrulama); yoksa genel metin. */
export function hataMetni(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e ?? '');
  const temiz = m.replace(/^[A-Za-z]*Error:\s*/, '').trim();
  return temiz && temiz.length < 200 ? temiz : 'İşlem şu an yapılamadı, lütfen tekrar deneyin.';
}
