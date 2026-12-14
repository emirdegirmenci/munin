# Kapasite, maliyet ve kullanım ölçümü

## Fabric tarafı
- Rayfin'in ayrıca ücreti yok; Fabric kapasitesinden CU düşer: SQL veritabanı (işlem + depolama),
  GraphQL istekleri (istek işleme süresi), OneLake (statik dosya okuma/yazma/depolama).
- Giriş, WebService ve `rayfin up` ayrıca ücretlendirilmez (tetiklediği SQL/OneLake hariç).
- Kesin CU: "Microsoft Fabric Capacity Metrics" uygulaması, öğe bazında. Yalnız kapasite yöneticisi görür.
  Kullanıcının yetkisi yoksa bunu açıkça söyle, rakam uydurma.
- Vekil ölçüm (veritabanı sahibiyken):
  - `SELECT ... FROM sys.dm_db_resource_stats` → 15 sn'lik CPU/bellek yüzdesi, aktif kalınan süre.
  - Query Store (`sys.query_store_runtime_stats` + `_interval`) → sorgu başına CPU süresi. Büyük payın
    Fabric'in kendi arka plan işleri (OneLake'e yansıtma / change feed) olabileceğini belirt.

## Mimari kararlar
- Analiz verisi derleme anında uygulamaya gömülürse pano gezintisi SQL'e hiç gitmez → en düşük yük.
- Veritabanını uyandıran şeyleri say: canlı veri sorgusu, kayıt yazma, yönetim ekranı. Kullanım olaylarını
  toplu ve yalnız olay varken gönder.

## LLM maliyeti (Fabric dışı)
- Model sağlayıcısının faturasına düşer, kapasiteye değil.
- Her soruda `usageMetadata`'dan girdi / önbellek / çıktı / düşünme token'larını al, fiyat tablosuyla
  mikro-dolar olarak kaydet. Fiyatı ezberden yazma, sağlayıcının güncel sayfasından al; tarihli fiyat
  değişikliklerini (ör. yıl başı artışı) koda tarihle işle. Önbellek fiyatı sayfada yoksa varsayımı belirt.
- Aylık bütçe dolunca modeli hiç çağırma (bkz. llm-asistan.md).
