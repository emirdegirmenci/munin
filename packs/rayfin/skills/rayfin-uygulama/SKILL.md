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
- **Yönetim paneli her uygulamada standarttır → `rayfin-yonetim` skill'i** (kimse istemese de kurulur; kullanım kaydı,
  yöneticiler, veri kaynakları, denetim). Yönetici listesi kodda değil uygulamanın `AdminUsers` tablosunda; sahipler
  Fabric secret `YONETIM_SAHIPLERI`. Yetki kararı sunucuda doğrulanmış e-postayla verilir; sekme yetkisizlere
  görünmez, doğrudan URL varsayılan sayfaya döner ("yetkiniz yok" yazma, RLS gibi davran).
- Kayıt tablolarına istemciye `create` izni verme; yazmayı fonksiyon yapsın (kim, ne zaman, ne).
- Paylaşım: workspace erişimi olmayanlara bağlantı paylaşımı mümkün; kimin göreceğini kullanıcıya sor.

## 4a. Yayın öncesi kontrol (SDLC, zorunlu; 2026-12-14)
`rayfin up` (tam yayın, `staticapp deploy`, `functions deploy` dahil) **kontrolden geçmeden çalıştırılmaz**.
- Kontrol: `python <bu skill>/scripts/rayfin_yayin_kontrol.py <uygulama klasörü>` → "Temiz" yazmalı.
  Ekip Munin'inde `rayfin` paketi kuruluysa aynı betik PreToolUse hook olarak `rayfin up` komutunu kendiliğinden
  durdurur; hook yoksa elle çalıştır, sonucu yayın notuna yaz.
- Neye bakar: yayına giden kaynaklar (ön yüz: `staticHosting.path`, yoksa kök → `src/`, `public/`, `index.html`;
  `rayfin/functions/src/`, `rayfin/rayfin.yml`, `rayfin/data/`, tüm `.env*`). Kişisel veri (e-posta, TC kimlik no,
  telefon, kişi kimliği alanları: PersonNo, EmplId, öğrenci no…; CSV başlığı dahil), sır (API anahtarı, parola,
  `VITE_` ile ön yüze giden KEY/SECRET/TOKEN; publishable anahtar hariç) ve LLM kuralı (aşağıda 6). Taze derleme
  varsa `public/`'ten yalnız pakete giren dosyalar sayılır; derlemede üretilen veri kapsam dışı (önce derle, elle çalıştır).
  Rapor bulgunun değerini yazmaz: dosya, satır, tür.
- Bulgu varsa yayın yok: kaynağı düzelt. Gerçekten gerekli ve kişisel olmayan bir değer ise (kurumsal rol adresi
  gibi) uygulama kökünde `.yayin-kontrol-izin.json` ile **gerekçeli** istisna ekle. İstisna kullanılırsa hook yayını
  durdurmaz ama **sorar** ve hangi istisnanın neden kullanıldığını listeler.
- Yetkili e-postaları kodda, depoda ve pakette durmaz: sahipler Fabric secret'ta, diğer yöneticiler uygulamanın
  SQL tablosunda (`rayfin-yonetim`). Kontrol ayrıca yönetim kitini denetler (`kit.py kontrol`): kit eksik, ortak dosya
  elle değiştirilmiş ya da kabuk bağlantısı yoksa yayın durur.
- Yayından sonra: canlıda bir kez açıp dene, kayıt tablolarından doğrula (bkz. 7).

## 5. Veri yerleşimi ve maliyet → reference/maliyet.md
- Değişmeyen/az değişen analiz verisini uygulamanın içine gömmek (derleme anında JSON) kapasite yükünü
  neredeyse sıfırlar: sayfa gezme ve filtre veritabanına gitmez. SQL'i yalnız yazma ve canlı veri için kullan.
- CU tüketimini yalnız kapasite yöneticisi "Fabric Capacity Metrics" uygulamasında görür. Yetki yoksa
  vekil ölçüm: `sys.dm_db_resource_stats` (CPU %), Query Store (`sys.query_store_runtime_stats`).
- Kullanım istatistiği: `rayfin-yonetim` kiti yapar (olaylar tarayıcıda birikir, yalnız olay varken 15 sn'de bir
  toplu gönderilir; boşta veritabanı uyanmaz).

## 6. LLM asistanı eklemek → reference/llm-asistan.md
**Zorunlu kural (2026-12-14): Gemini ya da başka bir LLM API anahtarı kullanan her uygulama** —
- anahtarı yalnız **Fabric secret**'tan okur (`rayfin secret set`, fonksiyonda `ctx.Secrets.X`); ön yüz modeli
  doğrudan çağırmaz, anahtar `.env`/`VITE_`/kod/komut satırında durmaz;
- **aylık bütçe** ve **kişi başı günlük soru sınırı** uygular (sunucuda, model çağrılmadan önce; varsayılanlar
  yönetim ekranından değiştirilebilir);
- **her çağrıyı loglar**: kim, ne zaman, soru, yanıt, token, maliyet, durum — uygulama kimliğiyle SQL INSERT,
  kullanıcıların tabloya yazma izni yok; okuma yalnız yetkililere.
**Kod yazma: `rayfin-yonetim` kitini `--chatbot` ile kur** (`kit.py kur <uygulama> --chatbot`). Gemini araç döngüsü,
`AppSettings` (bütçe, sınır), `ChatLogs` kaydı ve sohbet paneli hazırdır; model herkeste aynı (`gemini-3.8-flash`).
Uygulamaya özgü olan yalnız araçlar ve sistem talimatı (`rayfin/functions/src/asistan/araclar.ts`).
Yayın kontrolü (4a) bu üçünü denetler.
Araçlı (function calling) model, anahtar sunucuda, soru başı maliyet kaydı, aylık bütçe + kişi başı günlük
sınır (yönetim ekranından), kullanıcıya teknik hata gösterme, prompt injection korumaları, doğruluk ve
güvenlik test betikleri. Ucuz modeli kalite testi yapmadan seçme.

## 7. "Hazır" demeden önce
- Yayın kontrolü (4a) temiz.
- `tsc --noEmit`, testler, yayın; sonra canlı uygulamada her düğmeyi dene, sonucu veritabanından doğrula.
- Yetkisiz kullanıcıyla yönetim sekmesinin görünmediğini, doğrudan URL'nin yönlendirdiğini kontrol et.
- LLM varsa: doğruluk testi (bilinen cevaplı sorular) + güvenlik testi geçmeden yayınlama.
