---
name: rayfin-yonetim
description: Use whenever a Rayfin (Fabric App) is created, changed or deployed — every Rayfin app gets the standard admin panel (usage log of who opened which page how often, admins, data sources, audit log) without anyone asking — and when someone asks to add a chatbot / analysis assistant ("chatbot ekle", "asistan ekle", "LLM ekle") or an admin panel to a Rayfin app, or to grant admin rights, or before saying a Rayfin report is ready. Installs the same shared code from this skill's kit; never rewrite it.
---

# Rayfin yönetim kiti (standart yönetim paneli + isteğe bağlı analiz asistanı)

Her Rayfin uygulamasında **aynı kod** çalışır. Kod bu skill'in `kit/` klasöründedir ve `scripts/kit.py` ile kurulur.
Yeniden yazma, kopyalayıp değiştirme. Ortak bir şey değişecekse kiti değiştir (Munin PR) ve her uygulamada
`kit.py guncelle` çalıştır. `rayfin up` öncesi yayın kontrolü (rayfin-uygulama) `kit.py kontrol` çalıştırır.
Kit eksikse, ortak dosya elle değiştirildiyse ya da kabuk bağlantısı yoksa yayın durur.

## Ne zaman, ne kurulur
- **Her Rayfin uygulaması (kimse istemese de):** yönetim paneli ve kullanım kaydı.
  `python <bu skill>/scripts/kit.py kur <uygulama>`
- **"Chatbot / asistan ekle" denince:** aynı komuta `--chatbot`. Model herkeste aynıdır: `gemini-3.8-flash`, düşünme
  seviyesi "low". Aylık bütçe varsayılanı 1 USD, kişi başı günlük sınır 50 soru; ikisi de panelden değişir. Model ve
  fiyat `kit/rayfin/functions/src/kit/cekirdek.ts` içinde sabittir, uygulamada değiştirilmez.
- Var olan bir uygulamada eski kopyalar varsa (`src/asistan/*`, eski `ChatLog.ts`): `kur --zorla`. Eski dosyaları
  silmeden önce yedek klasöre taşı ve kullanıcıya söyle.

## Kitin yaptığı (dosyalar `kit/` altında, uygulamadaki yollarıyla)
| Parça | Dosyalar |
|---|---|
| Tablolar (istemciye kapalı) | `rayfin/data/` ChatLog, AppSetting, UsageEvent, AdminUser, AdminAudit, kitKapali, kitSchema |
| Sunucu: yetki, panel, kullanım | `rayfin/functions/src/kit/` cekirdekYetki.ts (saf), yonetim.ts, sql.ts |
| Sunucu: asistan (isteğe bağlı) | `rayfin/functions/src/kit/cekirdek.ts` (Gemini döngüsü, bütçe, sınır, ChatLogs) |
| Fonksiyon kayıtları | `function_app.ts` içinde `rayfin-kit:import` ve `rayfin-kit:yonetim` blokları (kit.py ekler) |
| Ön yüz | `src/kit/` Yonetim, Yoneticiler, BudgetCard, Kaynaklar, ChatPanel, yetki, kullanim, api, kit.css |
| Güvenlik testleri | `src/__tests__/rayfinKit.test.tsx` |
| Uygulamanın kendi ayarı | `src/kitAyar.ts` (CHATBOT, KAYNAKLAR, SAYFA_ADLARI). Bir kez oluşturulur, uygulamaya aittir |

Panelin bölümleri:
- **Kullanım:** kim, hangi sayfaya kaç kez girdi; oturum ve filtre sayıları; günlük tablo; son hareketler.
- **Asistan** (varsa): sorular, yanıtlar, token, maliyet, bütçe ve sınır ayarı.
- **Yöneticiler:** liste; sahip ise ekle/kaldır.
- **Veri kaynakları.**
- **Denetim kaydı:** kim, ne zaman, ne yaptı; eski ve yeni değer.

## Yetki modeli (fail-closed; değiştirme)
- Kimlik yalnız sunucuda doğrulanmış token'dan alınır: `ctx.getClaims().email`. İstemcinin gönderdiği e-postaya hiçbir
  kararda güvenilmez.
- **Sahipler:** Fabric secret `YONETIM_SAHIPLERI`, virgülle ayrılmış e-postalar. Kodda, depoda ve pakette e-posta yok.
  Sahipler panelden yönetici ekleyip kaldırır.
- **Yöneticiler:** sahipler + `AdminUsers` tablosunda durumu `aktif` olanlar. Paneli görürler, bütçe ve sınırı
  değiştirebilirler, yönetici ekleyemezler.
- Eklenen e-posta sahibin alan adında olmalıdır (kurumun kendi alan adı). Kaldırılan kayıt silinmez, durumu `kaldirildi` olur.
  Her işlem `AdminAudits` tablosuna yazılır.
- Kit tablolarının istemci politikası hiçbir girişle eşleşmez. Okuma ve yazma yalnız fonksiyonlardan, uygulama
  kimliğiyle ve sunucudaki yetki kararından sonra yapılır.
- Karar verilemezse reddedilir: token doğrulanamazsa, secret okunamazsa ya da SQL hata verirse kimse yönetici değildir.

## Kurulumdan sonra senin işin (kit.py hepsini sayar; `kontrol` "Temiz" demeden bitmez)
1. **Kabuk bağlantısı** (uygulamanın sayfa yöneticisi; örnek: gensek-dashboard `src/Pano.tsx`):
   - `const admin = useYonetim().yonetici;` ve `const sayfa = izinliSayfa(hashSayfa, admin, '<varsayılan>');`
   - `const yonetim = useYonetim();` sonra `useKullanimKaydi(sayfa, yonetim.hazir);` (yetki kararı gelmeden sayfa yazılmaz)
   - Filtre değişince `track('filter', sayfa, '<ne seçildi>')`.
   - Menüde Yönetim yalnız `admin` iken görünür.
   - `<Yonetim chatbot={CHATBOT} kaynaklar={KAYNAKLAR} sayfaAdlari={SAYFA_ADLARI} />`
   - Asistan varsa: `{CHATBOT && <ChatPanel altBaslik oneriler baglam baglamMetni email />}`
2. **`src/kitAyar.ts`:** veri kaynaklarını koddan doğrulayarak yaz: hangi sayfa, hangi model/tablo/dosya, asıl kaynak,
   ne zaman yenilenir. Tahmin yazma; README, betik ya da notebook satırına bak. TODO kalırsa kontrol geçmez.
3. **`rayfin/functions/src/yer.ts`:** `SQL_SERVER` ve `SQL_DATABASE`. Veritabanı adı `<SQLDatabase displayName>-<id>`
   biçimindedir; Fabric REST'ten okunur (`GET /v1/workspaces/<ws>/items?type=SQLDatabase`). Boşken panel çalışmaz.
4. **Asistan varsa:**
   - `src/asistan/araclar.ts`: uygulamanın araçları + sistem talimatı + sözlük. `Analyst` döndürür; örnek
     gensek-dashboard.
   - `askAnalyst` fonksiyonu kayıtta `email: dogrulanmisEposta(ctx) ?? ''` verir.
   - Gerçek veriden 20 soruluk doğruluk testi: `scripts/asistan_dogruluk.mjs`. Ücretli; LLM bütçe kuralı geçerli.
5. **Secret'lar (yayında, bulut işi; kullanıcı onayıyla):**
   - Geçici bir env dosyasına `YONETIM_SAHIPLERI=...` (asistan varsa `GEMINI_API_KEY` da) yaz.
   - `npx rayfin secret set --env-file <dosya>` çalıştır, dosyayı hemen sil.
   - Değeri komuta, sohbete ya da repoya yazma.

## "Hazır" demeden önce (zorunlu; hiçbirini atlama)
**Güvenlik**
- `npx vitest run`: kitin testleri. Girişsiz 401, sıradan kullanıcı 403, sahip olmayan yönetici ekleyemez, başka alan
  adı eklenemez, token doğrulanamazsa ret, istemci e-postası kullanılmaz.
- Uygulamaya eklenen her yeni fonksiyon için girişsiz 401 ve yetkisiz 403 testi yaz. Fonksiyon girdisini izin
  listesiyle süz.
- Yayından sonra: yönetici olmayan bir hesapla Yönetim sekmesi görünmüyor, `#/yonetim` adresi varsayılan sayfaya
  dönüyor. Sahiple yönetici ekleyip kaldır; denetim kaydında görün.

**Sayfa kontrolü**
- Her sayfayı aç, her filtreye ve düğmeye bas. Konsolda hata olmamalı.
- Boş durum, dar pencere ve 1280 px kontrol edilmeli.
- Yönetim › Kullanım tablosunda kendi gezintin görünmeli: sayfa adları doğru, sayılar tıklamalarınla aynı.

**Veri doğruluğu (körü körüne "rapor hazır" yok)**
- Panodaki her KPI'yı kaynaktan bağımsız bir sorguyla yeniden hesapla ve karşılaştır. Örnek: plaka-tanima
  `kontrol.json` + `model.test.ts`, gensek ve derslik `veri.test.ts`. Fark varsa nedeni bulunmadan yayın yok.
- Filtreli bir iki sayıyı da elle doğrula: kaynak sorgu ile ekrandaki sayı aynı mı.
- Veri kaynakları kartındaki her satır gerçek bir dosyaya, tabloya ya da betiğe karşılık gelmeli.
- Asistan varsa doğruluk testinin sonucunu (kaç/20, ortanca süre) rapora yaz.

**Yayın kontrolü:** `python <rayfin-uygulama>/scripts/rayfin_yayin_kontrol.py <uygulama>` "Temiz" demeli. Kişisel veri,
sır, LLM kuralı ve kit kontrolü birlikte çalışır.

## Kiti değiştirmek
Ortak dosyalar uygulamada elle değiştirilmez; kontrol bunu yakalar.
1. Değişikliği Munin'de `packs/rayfin/skills/rayfin-yonetim/kit/` altında yap, kit testlerini bir uygulamada çalıştır.
2. Gerekiyorsa `scripts/kit.py`'deki `SURUM`'u artır. PR aç.
3. Her uygulamada `kit.py guncelle` çalıştır. Değiştirilmemiş kit dosyaları yenilenir, elle değiştirilmiş olan atlanır
   ve raporlanır.
