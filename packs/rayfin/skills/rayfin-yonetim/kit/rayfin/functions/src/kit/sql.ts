/**
 * rayfin-yonetim kiti — uygulama kimliğiyle Fabric SQL bağlantısı. Elle değiştirme (kit.py kontrol).
 * Her çağrıda yeni havuz açılır ve kapanır: global sql.connect eşzamanlı çağrılarda kapanıyor (rayfin-uygulama tuzaklar).
 */
import { UserThrownError } from '@microsoft/fabric-user-data-functions';
import sql from 'mssql';

import { YetkiHatasi } from './cekirdekYetki.js';

import { kullaniciHatasi, type KitHavuz } from './yonetim.js';

export async function sqlPool(server: string, database: string, token: string) {
  if (!server || !database) throw new Error('SQL hedefi ayarlanmadı (rayfin/functions/src/yer.ts)');
  return new sql.ConnectionPool({
    server,
    database,
    options: { encrypt: true, trustServerCertificate: false },
    authentication: { type: 'azure-active-directory-access-token', options: { token } },
  }).connect();
}

/** Havuzu açar, işi yapar, kapatır. Hata ayrıntısı yalnız sunucu günlüğüne; kullanıcıya genel metin. */
export async function kitSql<T>(hedef: { server: string; database: string }, token: string, is: string, fn: (h: KitHavuz) => Promise<T>): Promise<T> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await sqlPool(hedef.server, hedef.database, token);
    return await fn(pool as unknown as KitHavuz);
  } catch (e) {
    console.error(`[rayfin-kit] ${is}:`, e instanceof Error ? e.message : e);
    const k = kullaniciHatasi(e);
    // 401/403 ayrımı istemciye özellik olarak gider (UserThrownError.properties.kod); mesaj kullanıcıya dönük metindir.
    throw k instanceof YetkiHatasi ? new UserThrownError(k.message, { kod: String(k.kod) }) : new UserThrownError(k.message);
  } finally {
    await pool?.close();
  }
}
