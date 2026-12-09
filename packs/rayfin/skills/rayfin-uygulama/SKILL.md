---
name: rayfin-uygulama
description: Use when someone wants to build, deploy, share, secure or estimate the cost of a Rayfin app (Microsoft Fabric Apps / App Backend, "fabric data app", @microsoft/rayfin-*), including adding an LLM chat assistant to it, or asks "rayfin kullanmak istiyorum", "Fabric'te uygulama/pano yayınla".
---

# Rayfin ile Fabric uygulaması

Rayfin, Microsoft'un açık kaynak (MIT) framework'üdür: React/Vite ön yüz + Fabric SQL veritabanı +
sunucu fonksiyonları + Entra girişi, tek komutla Fabric workspace'ine "App Backend" öğesi olarak yayınlanır.
Bu skill gerçek bir yönetim panosu projesinde öğrenilenlerden çıkarıldı. Sürüme özel API ayrıntısı için
önce projedeki sürüme kilitli dokümana bak (aşağıda); buradaki kurallar onları tamamlar.

## 0. İlk adım: kullanıcıyı doğru yere yönlendir
1. Ne istiyor? Pano / iç araç / form / LLM asistanı. Veri nerede, kim görecek, kim düzenleyecek?
   **Hedef aksi söylenmedikçe masaüstü web tarayıcısıdır** (1280–1920 px). Mobil / tablet düzeni, dokunmatik
   etkileşim ya da iOS görünümü için ayrıca uğraşma; kullanıcı isterse ekle. Dar pencerede bozulmaması yeter.
2. Ön koşullar: Fabric kapasitesi olan bir workspace, o workspace'te en az **Contributor**, Node 20+,
   `az login` oturumu. Kapasite yoksa yayın yapılamaz; bunu en başta söyle.
3. Proje kökü: kullanıcının Rayfin projeleri tek bir ana klasörde (OneDrive DIŞINDA; `node_modules`
   senkronda bozulur) alt klasör olarak dursun. Kaynak kod Fabric'te SAKLANMAZ (yalnız derlenmiş paket gider);
   ekip düzenleyecekse kodu ortak bir git deposuna koy.

## 1. Dokümanı projeden oku (ezberden API yazma)
- Projede `AGENTS.md` ve `.mcp.json` (rayfin docs MCP) varsa: `search_docs`, `get_doc`, `list_docs`.
- MCP yoksa proje kökünden: `npx rayfin docs search <konu>` (projenin `node_modules` sürümünü okur).
- `.agents/` klasörünü `.gitignore`'a koyma: `AGENTS.md` ona işaret eder, ekip arkadaşının Claude'u bulamaz.

## 2. Temel akış
```
npm create rayfin@latest <ad>          # ya da kurumun şablonu
npx rayfin login
npx rayfin up --workspace "<workspace adı>"     # şema + fonksiyon + statik site
npx rayfin up staticapp deploy                  # yalnız ön yüz
npx rayfin up functions deploy                  # yalnız fonksiyonlar
npx rayfin secret set --env-file <geçici dosya> # sırlar (bkz. güvenlik)
```
Yıkıcı şema değişikliği (tablo/kolon silme) `--force` ister: veri silinir, önce kullanıcıya sor.

## 3. Bilinen tuzaklar (hepsi yaşandı) → ayrıntı: reference/tuzaklar.md
- Uygulama adında `&` kabul edilmez ("ve" yaz).
- MSSQL'de `@text({ max: 8000 })` geçersiz → sınırsız metin için `@text()`.
- İstemci sorgu kurucusunda `.limit()` yok; `.first(n)` kullan. Güncelleme imzası
  `update({ id }, değerler)`; `update(id, değerler)` "argument id is required" verir.
- Veri politikası e-posta claim'i büyük/küçük harf farklı gelebilir; iki yazımı da `.or(...)` ile ekle.
- Fonksiyon içinden çağıranın kimliğiyle yazma (`getDataClient`) ve istemciden `create` sessizce boş
  dönebilir → denetim kaydı gibi zorunlu yazmaları **uygulama kimliğiyle parametreli SQL** ile yap.
- mssql'de global `sql.connect` havuzu eşzamanlı çağrılarda kapanır → her çağrıda
  `new sql.ConnectionPool(cfg).connect()`, işin sonunda `close()`.
- Butona koordinatla tıklayan tarayıcı testlerinde, uyarı satırı çıkınca düğme kayar; sonucu her zaman
  veritabanından doğrula.

## 4. Güvenlik ve yetki (fail-closed)
- Sır (API anahtarı) yalnız sunucuda: `rayfin secret set` + fonksiyonda `ctx.Secrets.X`. `VITE_` ortam
  değişkenine, ön yüze, repoya, komut satırına koyma; geçici env dosyasını hemen sil, `dist`'te ara.
- Yönetici ekranı: tabloya okuma politikası (yalnız izinli e-postalar), sekmeyi yetkisizlere hiç gösterme,
  doğrudan URL'de ana sayfaya yönlendir ("yetkiniz yok" yazma, RLS gibi davran).
- Kayıt tablolarına istemciye `create` izni verme; yazmayı fonksiyon yapsın (kim, ne zaman, ne).
- Paylaşım: workspace erişimi olmayanlara bağlantı paylaşımı mümkün; kimin göreceğini kullanıcıya sor.

## 5. Veri yerleşimi ve maliyet → reference/maliyet.md
- Değişmeyen/az değişen analiz verisini uygulamanın içine gömmek (derleme anında JSON) kapasite yükünü
  neredeyse sıfırlar: sayfa gezme ve filtre veritabanına gitmez. SQL'i yalnız yazma ve canlı veri için kullan.
- CU tüketimini yalnız kapasite yöneticisi "Fabric Capacity Metrics" uygulamasında görür. Yetki yoksa
  vekil ölçüm: `sys.dm_db_resource_stats` (CPU %), Query Store (`sys.query_store_runtime_stats`).
- Kullanım istatistiği: sayfa/filtre olaylarını istemcide biriktir, yalnız olay varken 15 sn'de bir toplu
  gönder (boşta veritabanını uyandırma).

## 6. LLM asistanı eklemek → reference/llm-asistan.md
Araçlı (function calling) model, anahtar sunucuda, soru başı maliyet kaydı, aylık bütçe + kişi başı günlük
sınır (yönetim ekranından), kullanıcıya teknik hata gösterme, prompt injection korumaları, doğruluk ve
güvenlik test betikleri. Ucuz modeli kalite testi yapmadan seçme.

## 7. "Hazır" demeden önce
- `tsc --noEmit`, testler, yayın; sonra canlı uygulamada her düğmeyi dene, sonucu veritabanından doğrula.
- Yetkisiz kullanıcıyla yönetim sekmesinin görünmediğini, doğrudan URL'nin yönlendirdiğini kontrol et.
- LLM varsa: doğruluk testi (bilinen cevaplı sorular) + güvenlik testi geçmeden yayınlama.
