# Rayfin tuzakları ve çözümleri

Her madde: belirti → neden → çözüm. Hepsi gerçek bir projede yaşandı (Rayfin CLI 2.0.x).

## Yayın
- **Ad reddedildi** → `&` gibi karakterler kabul edilmiyor → "ve" yaz.
- **`rayfin up` şema hatası, `@text({max:8000})`** → MSSQL'de geçersiz uzunluk → `@text()` (sınırsız).
- **Tablo silme / kolon kaldırma yayınlanmıyor** → yıkıcı değişiklik → `--force`; veri silinir, önce sor.
- **Uygulama kimliği** → fonksiyonlar öğe sahibinin kimliğiyle SQL'e bağlanır. Sahip ayrılırsa uygulama
  bozulabilir; kalıcı kullanımda bir servis hesabına taşımayı not et.

## Veri istemcisi
- **`.limit is not a function`** → kurucuda yok → `.select([...]).orderBy({...}).first(5000).execute()`.
- **`GraphQL errors: The argument id is required`** → `update(id, v)` yanlış → `update({ id }, v)`.
- **Yazma sessizce boş** → çağıranın kimliğiyle `create` politikaya takıldı ya da fonksiyonda
  `getDataClient` çağıran kapsamlı → zorunlu yazmaları uygulama kimliğiyle parametreli `INSERT` yap
  (`ctx.Tokens.Sql` ile token, `mssql` ile bağlantı). Her alanı `.input(ad, tip, değer.slice(0, n))` ile sınırla.
- **"Yanıt verilemiyor" eşzamanlı isteklerde** → global `sql.connect` havuzunu başka çağrı kapattı →
  çağrı başına `new sql.ConnectionPool(cfg).connect()`, sonunda `pool.close()`.

## Politika
- **Yetkili kullanıcı tabloyu okuyamıyor** → e-posta claim'i farklı harfle geliyor → küçük ve büyük
  yazımı `.or(...)` ile ekle.
- **Ayar tablosu**: okuma/ekleme/güncelleme yalnız yöneticilere; fonksiyon değerleri SQL'den okur,
  satır yoksa koddaki varsayılanı kullanır; değerleri aralık kontrolüyle doğrula (bozuk değerde varsayılan).

## Ön yüz
- **Grafik yazıları genişleyip bozuluyor** → SVG `viewBox` ölçekleniyor → genişliği ölç (`useLayoutEffect`
  + `ResizeObserver`), SVG'yi gerçek piksel genişliğinde çiz. Gizli/başsız pencerede ResizeObserver
  tetiklenmeyebilir; ilk ölçümü senkron yap.
- **Kabuk ile dosya düzenleme** → `sed` ile JSON/TS bozulabiliyor; çok satırlı değişikliği betikle ya da
  düzenleyici araçla yap, sonra `tsc`.

## Test
- Fabric içindeki uygulama çapraz kökenli iframe'de çalışır: erişilebilirlik ağacı ve konsol görünmez.
  Ekran görüntüsüyle tıkla, sonucu her zaman veritabanından doğrula.
- Uyarı/mesaj satırı çıkınca düğmeler kayar; tıklamadan önce yeni ekran görüntüsü al.
