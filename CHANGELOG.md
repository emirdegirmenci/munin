# Değişiklik günlüğü

Bu dosyadaki biçim [Keep a Changelog](https://keepachangelog.com/tr-TR/1.1.0/) önerisine, sürüm numaraları
[Anlamsal Sürümleme](https://semver.org/lang/tr/) kurallarına uyar. En yeni sürüm en üstte durur; Munin
güncellenince bu bölümlerin ilk maddeleri oturum başında kısa özet olarak gösterilir.

## [Unreleased]

## [1.6.1] - 2026-12-16

### Özet
- Aynı mesaja iki görev yazılması, yanlış oturuma görev yazılması ve aynı metinli iki projenin kararının tek sayılması düzeldi

### Düzeltilenler
- Hook ile saatlik iş aynı dökümü eşzamanlı eşitlediğinde eski okuma yeniyi (yanıt, dosya ofseti) ezebiliyordu;
  eşitleme artık tek yazma işleminde. Kilit alınamazsa hook sessizce geçer, saatlik iş sonraki turda tamamlar.
- Ajan ile otomatik doldurma aynı mesajı farklı özetlerle yazınca iki görev oluşuyordu. Artık yalnız hâlâ açık
  mesajlar bağlanır; hepsi başka görevdeyse yeni görev yazılmaz, mevcut görev döner.
- `--session auto`: aynı klasörde 30 dakika içinde iki etkin oturum varsa en yenisini tahmin etmez, `--session`
  ister. `CODEX_THREAD_ID` ortam değişkeni tanımlıysa ve o oturum klasörün oturumları arasındaysa o seçilir;
  tanımlı ama bulunamıyorsa başka oturum tahmin edilmez.
- Görev yazarken `skip` ile kapatılmış mesajlar gerçek görev sayılmaz; ajanın yazdığı görev kaybolmaz. Eşitleme ve
  görev yazma, çağıranın açık işlemini geri almaz.
- Karar, olgu ve diğer kayıtların tekrar denetimi projeyi de kullanır: aynı metinli iki projenin kararı artık tek
  kayıt sayılmaz. Eski kayıtlar aynı projede yine tekrar sayılır.

## [1.6.0] - 2026-12-16

### Özet
- "Munine işle" dediğinde oturum kendi kendini işlendi listesine alır; sonradan yeni istek gelirse yeniden açılır

### Eklenenler
- `munin kuyruk done <kimlik>`: kuyrukta olmayan oturumu da dökümünden bulup işlendi listesine alır. Kimlik tam
  ya da SessionStart satırındaki ilk 8 hane olabilir; birden çok oturuma uyan kısa kimlik reddedilir.
- SessionStart satırı oturumun kısa kimliğini (`oturum=<8 hane>`) ve "munine işle" adımını satırın başında
  gösterir (uzun satır kırpılsa da kaybolmaz).
- `munin kuyruk show` da kısa kimliği kabul eder. Kimlikte yalnız harf, rakam ve tire kabul edilir.

### Değişenler
- İşlenmiş oturum (elle ya da saatlik işle) yalnız YENİ kullanıcı isteği gelince yeniden açılır; ajanın kapanış
  cevabı açmaz ve böyle değişen döküm boşta taramada bir daha ayrıştırılmaz. Kısa oturumlar (en az istek sayısının
  altı) kuyruğa hiç alınmadığı için yeni istekle de açılmaz, yalnız tekrar okunmaz. 60 günlük sıkıştırma bu eşiği korur.

### Düzeltilenler
- İşaret sırasında dökümüne yazılan mesaj kaçmaz: dosya zamanı okumadan önce alınır.
- Dökümü kaybolmuş bekleyen oturum saatlik işte kapatılabilir (kuyrukta takılı kalmaz).

## [1.5.1] - 2026-12-15

### Özet
- Yönetim paneli canlıda "veri okunamadı" hatası vermiyor

### Düzeltilenler
- `rayfin-yonetim` kiti: Rayfin istemcisi fonksiyonun JSON metni çıktısını kendisi nesneye çevirebiliyor; panel ikinci
  kez çözmeye çalışınca "[object Object] is not valid JSON" veriyordu. Panel artık metni de nesneyi de kabul eder
  (test eklendi; canlıda doğrulandı).

## [1.5.0] - 2026-12-15

### Özet
- Her Rayfin uygulamasına aynı yönetim paneli kurulur: kim hangi sayfaya kaç kez girdi, yöneticiler, veri kaynakları, denetim
- Analiz asistanı istenince aynı kodla eklenir: aynı model, aylık bütçe, kişi başı günlük sınır, her soru kayıtlı
- Yönetici listesi koda yazılmaz: sahipler Fabric secret'ta, diğer yöneticiler panelden eklenir

### Eklenenler
- `rayfin-yonetim` skill'i ve kiti (`packs/rayfin/skills/rayfin-yonetim/`): `kit.py kur <uygulama> [--chatbot]`,
  `guncelle`, `kontrol`. Kitin parçaları:
  - Tablolar: `UsageEvents`, `AdminUsers`, `AdminAudits`, `AppSettings`, `ChatLogs`; hepsi istemciye kapalı.
  - Sunucu: yetki, panel ve kullanım fonksiyonları.
  - İsteğe bağlı Gemini çekirdeği (`gemini-3.8-flash`, düşünme "low").
  - Ön yüz: Yönetim paneli (Kullanım, Asistan, Yöneticiler, Veri kaynakları, Denetim kaydı) ve sohbet paneli.
  - Güvenlik testleri.
- Yetki sunucuda verilir: doğrulanmış token e-postası, Fabric secret `YONETIM_SAHIPLERI` (sahipler) ve `AdminUsers`
  tablosu. Karar verilemezse reddedilir. Yönetici ekleme ve kaldırma yalnız sahiplere açık, yalnız aynı alan adına
  yapılır ve her işlem eski ve yeni değeriyle denetim kaydına yazılır.

### Değişenler
- Yayın kontrolü (`rayfin_yayin_kontrol.py`) yönetim kitini de denetler: kit eksik, ortak dosya elle değiştirilmiş,
  kabuk bağlantısı ya da veri kaynakları eksikse yayın durur. Bilerek kitsiz uygulama için gerekçeli istisna:
  desen `rayfin-yonetim`.
- `rayfin-uygulama` skill'i yönetim ekranı ve LLM asistanı için kendi örneği yerine kiti gösterir.

### Düzeltilenler
- Yayın kontrolü LLM anahtarını yalnız `secrets` listesinin ilk kaydında arıyordu; artık listenin herhangi bir yerinde bulur.

## [1.4.0] - 2026-12-14

### Özet
- Rayfin paketi yayından önce kişisel veri, sır ve LLM kurallarını denetler; bulgu varsa yayın durur
- LLM kullanan Rayfin uygulamalarında anahtar Fabric secret'ta durur, bütçe ve günlük sınır uygulanır, her çağrı kayda geçer
- Oturum kuyruğu artık tek soruyla başlayıp uzun inceleme yapılan oturumları da kayda alır

### Eklenenler
- `rayfin` paketi: yayın kontrolü (`rayfin-uygulama/scripts/rayfin_yayin_kontrol.py`). PreToolUse hook olarak yalnız
  `rayfin up` gerçekten çalıştırılınca devreye girer (npx/pnpm/yarn/bunx, `npm run <script>`, `bash -c`/`pwsh -Command`,
  `cd` zinciri dahil; tırnak, heredoc ve here-string içindeki metin sayılmaz). Yayına giden kaynaklarda e-posta, TC kimlik
  no, telefon, kişi kimliği alanları, API anahtarı, parola ve `VITE_` ile ön yüze giden sır arar; LLM kullanan
  uygulamada Fabric secret + bütçe + kayıt şartını denetler. Taze derleme varsa `public/`'ten yalnız pakete giren
  dosyaları sayar. Bulgu varsa yayını durdurur; gerekçeli istisna (`.yayin-kontrol-izin.json`) kullanılırsa sorar.
  stdin'i en çok 3 sn bekler; diğer komutlarda ~0,1 sn. Elle: `python <skill>/scripts/rayfin_yayin_kontrol.py <uygulama>`.
- `rayfin-uygulama` skill'i: "Yayın öncesi kontrol (SDLC)" bölümü ve LLM kullanan her uygulama için zorunlu kural
  (anahtar yalnız Fabric secret, aylık bütçe + kişi başı günlük sınır, her çağrı kayıt tablosuna).
- Bakım (`maintain.py`) artık `notes/` içindeki kırık `[[wikilink]]` ve göreli `.md` linklerini `memory/reviews/kirik-linkler.md`'ye yazar; hiçbir şeyi silmez ya da düzeltmez, `notes/memory-archive` taranmaz.

### Düzeltilenler
- Oturum kuyruğu 3'ten az soru içeren oturumları hiç almıyordu; tek mesajla başlayıp uzun inceleme
  yapılan oturumlar (alarm/olay analizi) kayda geçmiyordu. Artık az soru olsa da asistan en az 1500
  karakter yazdıysa oturum kuyruğa alınır (`backfill` ve oturum sonu aynı kuralı kullanır).

## [1.3.0] - 2026-12-11

### Özet
- Yeni `klasor-duzeni` paketi: projeler tek kök klasörde, worktree'ler `wt/` altında, PR'ı merge olan worktree silinir
- Kullanıcı "klasörlerimi düzenle" derse Claude önce envanter çıkarır, öneri yapar, onaysız taşımaz
- Paket isteğe bağlıdır; hiçbir role varsayılan değil, yalnız kullanıcı isterse kurulur

### Eklenenler
- `packs/klasor-duzeni`: kural dosyası ve `klasor-duzeni` skill'i; yeni proje/worktree yeri ve merge sonrası güvenli silme.
- `klasor-duzeni` skill'i düzen isteyene envanter, bağımlılık, öneri, taşıma ve doğrulama adımlarını izler.
- `KURULUM.md` paket listesi ve `munin` skill'i: `klasor-duzeni` yalnız kullanıcı isterse önerilir.

## [1.2.3] - 2026-12-10

### Özet
- Kurulum bir proje sanal ortamındaki (.venv) Python'u görürse kendisi asıl Python'a geçer
- Claude Munin hatalarını kullanıcıya ham göstermez; düzeltir ya da tek cümleyle çözüm önerir
- Munin'in kusuru olan hatalarda Claude bir kez "bildirmek ister misin?" diye sorar ve issue açar

### Değişenler
- `install.py`: sanal ortamdan çalıştırılırsa aynı komutu asıl Python'la yeniden çalıştırır; hook'lar, saatlik
  iş ve ayar dosyası `.venv` yoluna bağlanmaz. Asıl Python bulunamazsa hiçbir şey yazmadan durur (çıkış 6).
- `munin doktor`: "python sanal ortam değil" satırı (uyarı; güncelleme sonrası doğrulamayı düşürmez).
- CLAUDE.md bölümü: hata olunca `munin doktor` ile düzelt, gerekirse bildirmeyi öner; yönetici gereken adımda
  "bu adım srv (yönetici) hesabı ister" de.
- Güncelleme bildirimi: başarılıysa "sağlık kontrolünden geçti"; başarısızsa Claude önce doktorla bakar.
- `KURULUM.md`: `uv python find` ev klasöründe; kayıtlı Python silinirse onarım; srv gereken adımlar; hata
  bildirme. `munin` skill'i: "Hata bildirmek" bölümü (`--label bug`, gizlilik taraması, gh yoksa elle).

## [1.2.2] - 2026-12-10

### Özet
- Fabric girişinde cihaz kodu (`--use-device-code`) artık önerilmiyor: KU'da bu giriş yöntemi engelli
- Önerilen giriş `az login --allow-no-subscriptions`; pencere gelmezse tarayıcıdan giriş yolu gösterilir
- "You don't have access to this" ekranı çıkarsa ne yapılacağı kurulum rehberinde anlatılıyor

### Düzeltilenler
- `munin fabric` (fabric_doctor): giriş yapılmamışsa etkileşimli giriş, görev çubuğu uyarısı ve
  `core.enable_broker_on_windows=false` ile tarayıcı yedeği önerilir; device code'un neden çalışmadığı yazılır.
- `KURULUM.md` sorun giderme: "You don't have access to this" ekranının anlamı ve ne zaman BT'ye gidileceği.
- `connecting-to-fabric` (reference/auth.md): KU'da device code önerilmemesi notu.

## [1.2.1] - 2026-12-09

### Özet
- Claude sohbette yalnız karar, hata ve açık işi değil, ilgili her kalıcı notu panoya ayrı ayrı yazar
- Ölçülen sayılar, ortam bilgisi, tercihler ve dersler de olduğu an kaydedilir
- Rayfin panoları aksi söylenmedikçe masaüstü web için yapılır; mobile boşuna emek harcanmaz

### Değişenler
- Çekirdek skill'deki "Panoya anında kayıt" listesi örnek olarak yazıldı; olgu, tercih, profil, görev ve
  ders türleri de eklendi; geçici ayrıntıların yazılmaması kuralı eklendi.
- `rayfin-uygulama` ve `ku-tasarim-dili`: hedef varsayılan olarak masaüstü web (1280–1920 px); mobil, tablet
  ve iOS görünümü yalnız istenirse.

## [1.2.0] - 2026-12-09

### Özet
- Yeni, isteğe bağlı `rayfin` paketi: Rayfin ile Fabric'te pano ve iç uygulama yapacaklar için rehber
- KU tasarım dili: 23 kütüphanelik görsel katalog, her kütüphane için KU renk teması, hazır KU bileşenleri
- Yaptığın skill ya da tasarımı tek onayla ekiple paylaşabilirsin; paketlemeyi ve PR'ı Claude yapar

### Eklenenler
- `packs/rayfin` (isteğe bağlı, hiçbir role varsayılan değil): `rayfin-uygulama` (kurulum, yayın, bilinen
  tuzaklar, yetki, kapasite ölçümü, LLM asistanında bütçe/sınır/prompt injection korumaları ve testleri),
  `ku-tasarim-dili` (karar akışı: varsayılan KU kütüphanesi, gerekirse katalogdan seçim, renkler her zaman
  KU; lisans kuralları; `ku-tema/` uyarlayıcıları; `katalog/` görselleri ve örnek kodları), `munin-katki`
  (yeniden kullanılabilir işi ayıklayıp gizlilik taramasından geçirerek PR olarak önerme).
- Paket önerisi Rayfin konuşmalarını tanır (Türkçe karakterli yazımlar dahil) ve paketi bir kez önerir.

### Değişenler
- Claude kararları, bulunan hataları ve açık işleri sohbet sırasında, olduğu an ve ayrı ayrı panoya yazar;
  hata düzelince ya da iş bitince aynı oturumda kapatır (önceden çoğu iş sonunda toplu yazılıyordu).

## [1.1.3] - 2026-12-08

### Özet
- Arka plan kâtibi konuşmanın son mesajına cevap vermeye kalkmıyor, yalnız kayıt çıkarıyor
- Bu yüzden boş kalan saatlik işlemeler ve görev doldurmaları artık kayıt üretiyor
- Düzeltme tek model çağrı noktasında, Munin'in bütün arka plan çağrıları korunur

### Düzeltilenler
- Döküm kullanıcının bir mesajıyla bitince model talimatı bırakıp o konuşmayı sürdürüyordu
  ("Tamam, bir şey yapmıyorum…"); cevap JSON olmadığı için oturum kayıtsız kalıyor, denemeler
  tükenince atlanıyordu. Model girdisi artık açıkça sınırlanır ve sonuna "konuşmayı sürdürme,
  yalnız istenen biçimde cevap ver" hatırlatması eklenir. Düzeltme tek model çağrı noktasında
  (`run_model`), saatlik kuyruk ve görev doldurma ikisi de korunur.

## [1.1.2] - 2026-12-07

### Özet
- Codex'in betiklerle çalıştırılan (`codex exec`) oturumları artık senin isteğin gibi görev olarak kaydedilmez
- Daha önce böyle kaydedilmiş oturumlar saatlik işte bir kez düzeltilir, açık mesajlarından görev yazılmaz
- Bu oturumlar kişisel öneri ve paket önerisi sayımına da girmez

## [1.1.1] - 2026-12-07

### Özet
- Masaüstünde ya da klasörsüz açtığın sohbetler de artık Munin'e girer (saatlik iş açıksa)
- Repoya kişisel veri girmesin diye `munin gizlilik` taraması eklendi, her PR'da GitHub'da da çalışır
- Güncelleme bildirimi artık maddeleri cümle ya da kelime ortasında kesmiyor

### Değiştirilenler
- Kurulumda adın sorulmaz; ilk kurulumda Munin kısaca kendini anlatır (1.1.0'dan beri)

## [1.1.0] - 2026-12-07

### Eklenenler
- Masaüstünde ya da klasörsüz açıp günlerce kapatmadığın sohbetler de artık deftere girer: saatlik iş, bir
  saattir sessiz duran son 3 günün konuşmalarını kuyruğa alır.
- Saatlik iş kapalıysa ve işlenmeyi bekleyen konuşman varsa Munin bunu bir kez söyler; açmak tek komut:
  `munin saatlik ac` (zamanlayıcıyı kurar, çalıştığını doğrular, ancak sonra ayarı açar). İşlenecek konuşma ya da görev
  yoksa model çağrısı yok.
- Repoya kişisel veri girmesin diye tarayıcı: `munin gizlilik`. Her PR'da GitHub'da da çalışır; bulduğu değeri
  ekrana basmaz. Munin'de hata bulan Claude, sana sorup onayınla PR açabilir (önce bu taramadan geçer).
- İlk kurulumda kısa bir "Munin nedir, nasıl çalışır" açıklaması.

### Değiştirilenler
- Kurulumda adın sorulmaz; Munin seninle adınla değil, doğal konuşur.
- İsteğe bağlı sorular (öneri, tanışma, saatlik iş) en fazla haftada bir gelir; sürüm bildirimi bunun dışında.
- `munin ara` aynı konuda çok kayıt varken yeni kayıtları biraz öne alır (alaka skoruna en çok %30,
  yarı ömrü 30 gün; "hangi aşamada kalmıştı", "geçenlerde" gibi sorular). Çok daha alakalı eski kayıt
  yine üstte kalır. Gösterilen skor ve "sonuç yok" eşiği değişmedi; `munin unut` adayları eskisi gibi
  yalnız alakaya göre sıralanır. 40 soruluk ölçümde (18'i gerçek kullanıcı sorusu) ilk 5'te doğru
  kaydı bulma 0,88'den 0,93'e (gerçek sorularda 0,83'ten 0,89'a), MRR 0,75'ten 0,80'e çıktı.
- Proje olmayan bir klasörde (masaüstü, ev dizini, klasörsüz oturum) açılan oturum artık boş sayılarla
  başlamaz: SessionStart satırı bütün projelerin açık işlerini, derslerini ve son hareketli projeleri
  gösterir.

## [1.0.1] - 2026-12-07

### Düzeltilenler
- `munin fabric` her çağrıda, `munin gecmis --tum` / `--days N` ise oturumları kuyruğa ekledikten sonra
  `UnboundLocalError` ile çöküyordu (kurulumun 6. ve 7. adımları). `main()` içindeki yerel import
  kaldırıldı. (#1, teşekkürler @bsakrulu)

## [1.0.0] - 2026-12-06 — ilk sürüm

### Eklenenler
- Claude Code için kendi kendine çalışan ikinci beyin: kararları, dersleri ve yapılan işleri yerelde kaydeder,
  gerekince kaynağıyla hatırlar. Telemetri yok, API anahtarı yok.
- Python ile çalışan kurucu (`install.py --plan / --apply / --uninstall`): kabuk yok, önce plan gösterir,
  ayar dosyalarını yedekler, kullanıcının değiştirdiği dosyanın üstüne yazmaz (çatışmayı sorar).
- Exec biçiminde hook'lar (mutlak Python + mutlak betik); Git Bash engelinden etkilenmez.
- Rol paketleri: Fabric/Power BI, PR kontrolü, güvenli komut (DevOps), yönetici raporu, LLM bütçe.
- Profil, dersler ve kanıtlı öneriler: kısa tanışma soruları, ders kayıtları, yalnız kanıtlı tekrarlarda
  kişisel hook/skill önerisi; onaylı şablonlardan kişisel hook'lar ve kişisel skill'ler.
- Kendiliğinden bakım: dosyalar büyümez, eski bölümler tarihli arşive taşınır, dersler tekilleşir.
- ChatGPT ya da claude.ai'nin senin hakkında bildiklerini onayınla Munin'e aktarma (`hakkimda-aktar`).
- Vault kökünde `AGENTS.md`: Codex gibi diğer asistanlar da Munin'i salt okunur kullanabilir.
- Kendini güncelleme: her gün bir kez yalnız resmi GitHub Release'e bakar; aynı ana sürümdeki yenilikleri
  kendisi kurar, sağlık kontrolü yapar, sorun çıkarsa önceki kurulumu geri koyar ve sana söyler. Büyük
  sürümleri sorar. Komutlar: `munin surum`, `munin guncelle`, `munin geri-al`, `munin yenilikler`;
  kapatmak için "otomatik güncellemeyi kapat".
- Windows ve macOS desteği (Görev Zamanlayıcı / launchd ile isteğe bağlı saatlik iş).
