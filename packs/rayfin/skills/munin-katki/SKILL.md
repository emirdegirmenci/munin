---
name: munin-katki
description: Use when the user built something reusable that teammates could use (a skill, a design/chart component, a dashboard template, a checklist, a lesson set) and it could go to the shared Munin repo, or when the user says "bunu ekiple paylaş", "Munin'e gönder", "skill olarak ekle", "paket yap". Claude does all packaging, privacy scanning and the pull request; the user only approves.
---

# Munin'e katkı (paketleme ve gönderme Claude'da)

Amaç: ekipten biri işini yaparken ortaya çıkan yeniden kullanılabilir şeyi (skill, tasarım bileşeni, şablon,
kontrol listesi) kullanıcıya iş yüklemeden ortak Munin reposuna önermek. Kullanıcı yalnız "evet" der ve
gönderilecek özeti onaylar; gerisini sen yaparsın. Birleştirme (merge) repo sorumlusundadır, sende değil.

## Ne zaman öner
- Bir iş bitti ve içinde başka projede de işe yarayacak bir parça var: tekrar kullanılabilir bileşen, aynı
  hatayı önleyen kurallar, bir aracın kurulum/yayın tarifi, test betiği deseni.
- Oturumda bir kez, iş bittikten sonra, tek cümleyle sor: "Bu <şey> ekipteki diğerlerinin de işine yarar;
  Munin'e paket olarak önereyim mi? Kişisel ve kuruma özel bilgiyi ayıklarım, sen sadece onaylarsın."
- Hayır derse bu oturumda tekrar sorma. Kullanıcının seviyesine göre konuş (`munin ayarlar goster`).

## Adımlar (hepsini sen yap)
1. **Kapsamı belirle:** hangi dosyalar, hangi pakete (var olan paket: `packs/<ad>`; yoksa yeni paket).
   Bir skill = `SKILL.md` (ön bilgi: `name`, `description` İngilizce tetikleyici + Türkçe gövde) +
   gerekirse `reference/`, `scripts/`, bileşen klasörü. Paket = `pack.json` (`name`, `title`, `summary`,
   `roles`, `skills`, `hooks`, `rules`).
2. **Genelleştir ve ayıkla:** kişi adı, e-posta, kullanıcı klasörü yolu, workspace/kiracı/sunucu adı ve
   GUID'leri, anahtar/token, iç URL'ler, müşteri/öğrenci verisi, sohbet ve sistem talimatı metinleri
   (prompt) çıkar. Kurala dönüştür: "şu oldu → şunu yap". Gerçek veri yerine sahte örnek veri koy.
3. **Repoyu hazırla:** `gh auth status` (çalışmıyorsa kullanıcıyı adım adım giriş yaptır). Repo:
   `emirdegirmenci/munin`; yazma yetkisi yoksa fork. Kopya: `~/.munin/katki/munin` (vault'un içine değil; yoksa
   `gh repo clone`, varsa `git fetch` + ana dal). Dal: `katki/<kısa-ad>`.
4. **Ekle ve denetle:** dosyaları koy; `munin gizlilik --repo .` temiz olmalı (bulunan değer ekrana
   basılmaz; dosya/satıra bak, düzelt). `munin doktor` sorunsuz olmalı; paketteki her `SKILL.md`'nin
   ön bilgisinde `name` ve `description` olmalı, `pack.json` geçerli JSON olmalı.
   `CHANGELOG.md`: en üstte `## [Unreleased]` yoksa aç, "Eklenenler" altına tek satır (sürümü repo sorumlusu verir).
5. **Onay al:** kullanıcıya göster: hangi paket, hangi dosyalar, bir cümle ne işe yarar, ayıklanan bilgi
   türleri; "PR senin GitHub hesabınla gider, anonim değildir" de. Açık "evet" gelmeden gönderme.
6. **Gönder:** commit yazarı noreply (`gh api user --jq '.id,.login'` → `git -c user.name=<login> -c
   user.email=<id>+<login>@users.noreply.github.com commit ...`). `munin gizlilik --cwd . --git-range
   origin/main..HEAD` temiz olmalı. Dalı push et, başlık/gövdeyi dosyaya yaz, `munin gizlilik --stdin` ile
   tara, `gh pr create --body-file <dosya>`. Ana dala push etme, PR'ı birleştirme.
7. **Bildir:** PR bağlantısını ver; "repo sorumlusu inceleyip birleştirince herkesin Munin'ine güncellemeyle
   gelir" de. Deftere: `munin kaydet --kind karar --add "Munin'e <paket> önerildi (PR #N)"`.

## Yapma
- Kullanıcıdan dosya taşıma, komut yazma, git öğrenme bekleme.
- Kişisel/kurumsal tanımlayıcıyı "nasılsa özel repo" diye bırakma.
- Başkasının kodunu (lisansı belirsiz) pakete koyma; açık kaynaksa lisansını ve kaynağını belirt.
