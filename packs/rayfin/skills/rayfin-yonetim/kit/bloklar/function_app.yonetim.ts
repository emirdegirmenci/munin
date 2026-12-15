// <rayfin-kit:yonetim> — kit.py yönetir, elle değiştirme. Yönetim paneli + kullanım kaydı fonksiyonları.
// Gövdeler src/kit/yonetim.ts'te; her yönetim işinde yetki sunucuda, doğrulanmış e-posta ile verilir (fail-closed).
// Arayüzler bu dosyada tanımlı: Fabric fonksiyon tarayıcısı parametre tiplerini kayıt dosyasından okur.

type KitSema = Record<string, unknown>;
const KIT_HEDEF = { server: KIT_SQL_SERVER, database: KIT_SQL_DATABASE };

export interface KitOlayIn {
  kind: string;
  page: string;
  detail: string;
  at: string;
}

udf.func(
  'logEvents',
  async (events: KitOlayIn[], sessionId: string, screenW: number, browser: string, ctx: RayfinContext<KitSema, AudienceType.Sql>): Promise<number> =>
    kitSql(KIT_HEDEF, ctx.Tokens.Sql, 'logEvents', (h) => kitYonetim.kullanimKaydet(ctx, h, { events, sessionId, screenW, browser })),
  [],
);

udf.func(
  'yonetimDurumu',
  async (ctx: RayfinContext<KitSema, AudienceType.Sql>): Promise<{ email: string; sahip: boolean; yonetici: boolean }> =>
    kitSql(KIT_HEDEF, ctx.Tokens.Sql, 'yonetimDurumu', (h) => kitYonetim.yetkiDurumu(ctx, h)),
  [],
);

udf.func(
  'yonetimVerisi',
  async (gun: number, ctx: RayfinContext<KitSema, AudienceType.Sql>): Promise<string> =>
    kitSql(KIT_HEDEF, ctx.Tokens.Sql, 'yonetimVerisi', async (h) => JSON.stringify(await kitYonetim.yonetimVerisi(ctx, h, gun))),
  [],
);

udf.func(
  'yonetimAyarKaydet',
  async (ad: string, deger: string, ctx: RayfinContext<KitSema, AudienceType.Sql>): Promise<string> =>
    kitSql(KIT_HEDEF, ctx.Tokens.Sql, 'yonetimAyarKaydet', (h) => kitYonetim.ayarKaydet(ctx, h, ad, deger)),
  [],
);

udf.func(
  'yoneticiEkle',
  async (email: string, ctx: RayfinContext<KitSema, AudienceType.Sql>): Promise<string> =>
    kitSql(KIT_HEDEF, ctx.Tokens.Sql, 'yoneticiEkle', (h) => kitYonetim.yoneticiEkle(ctx, h, email)),
  [],
);

udf.func(
  'yoneticiKaldir',
  async (email: string, ctx: RayfinContext<KitSema, AudienceType.Sql>): Promise<string> =>
    kitSql(KIT_HEDEF, ctx.Tokens.Sql, 'yoneticiKaldir', (h) => kitYonetim.yoneticiKaldir(ctx, h, email)),
  [],
);
// </rayfin-kit:yonetim>
