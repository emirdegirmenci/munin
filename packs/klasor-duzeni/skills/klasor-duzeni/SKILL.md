---
name: klasor-duzeni
description: Klasör düzeni. Kullanıcı "klasörlerimi düzenle", "projelerim dağınık", "arşive ne gitmeli", "yeni proje açalım", "worktree aç" dediğinde, yeni repo/worktree açarken ve bir worktree'nin PR'ı merge olduğunda kullan.
---

# Klasör düzeni

Komut `munin` = `{{MUNIN}}` (PowerShell: başına `& `).

## Yeni proje ya da worktree açarken
1. Kökü bil: `munin ara tercih proje kökü` çıktısında "Proje kökü:" ile başlayan bir kayıt yoksa kullanıcıya
   sor (öneri: Windows `C:\Projeler`, diğerleri `~/projeler`) ve kaydet:
   `munin kaydet --kind preference --add "Proje kökü: <yol>"`.
2. Repo → `<kök>/<kısa-ad>`. Worktree → önce `git -C <kök>/<repo> fetch`, sonra
   `git -C <kök>/<repo> worktree add <kök>/wt/<repo>-<kısa-ad> -b <dal> origin/<varsayılan-dal>`.
3. Kökteki `KLASORLER.md` dizinine bir satır ekle (yoksa oluştur): klasör, ne olduğu, uzak repo.

## PR merge olunca
Worktree'yi silmeyi ancak hepsi tutarsa öner:
- `gh pr view <no> -R <sahip>/<repo> -q .state --json state` → `MERGED`
- `git -C <worktree> status --porcelain` boş (commit'lenmemiş ya da izlenmeyen dosya yok)
- `git -C <worktree> rev-parse HEAD` = `gh pr view <no> -R <sahip>/<repo> -q .headRefOid --json headRefOid`
- `git -C <worktree> status --porcelain --ignored` içindeki `!!` satırları yalnız yeniden üretilebilir
  önbellekler (`node_modules`, `.venv`, `venv`, `__pycache__`, `.pytest_cache`, `dist`, `build`). `.env`, yerel
  veri, çıktı, notebook gibi yok sayılmış başka dosya varsa listeyi kullanıcıya göster: `git worktree remove`
  bunları da kalıcı olarak siler.
- Oturumun çalıştığı klasör o worktree'nin içinde değil. İçindeyse silme; kullanıcıya başka klasörden
  silmesini söyle.

Tutuyorsa kullanıcıya bir kez sor ("PR #<no> merge oldu, `<worktree>` silinsin mi? dal kalır"); evet derse
`git -C <ana-repo> worktree remove <worktree>`. Bu silme geri dönüşüm kutusuna gitmez. Dalı silme. Biri
tutmuyorsa silme, nedenini söyle. Dizinden satırı kaldır.

## Kullanıcı klasör düzeni isterse
Önce rapor, sonra iş. Onaysız hiçbir şeyi taşıma ya da silme.

1. **Envanter.** Kökteki her üst klasör için: dosya sayısı ve boyut (`node_modules`, `.venv`, `.git` hariç),
   son değişiklik tarihi, git durumu (repo mu worktree mü, dal, commit'lenmemiş değişiklik, uzak repo),
   worktree'lerin PR durumu (`gh pr list --head <dal> --state all`).
2. **Bağımlılıklar.** Taşınacak yolu kim okuyor: Docker bind mount'ları (`docker inspect`), junction ve
   sembolik bağlar, sanal ortamlardaki editable kurulumlar (`*.pth`, `direct_url.json`), `.env` dosyaları,
   kullanıcının ayar dosyaları ve Claude kayıtları (`~/.claude.json` projeleri, `~/.claude/projects/<klasör>`
   klasörleri, oturum `.jsonl` dosyalarındaki `cwd`).
3. **Öneri.** Aktif projeler kökte kalır; worktree'ler `wt/`, tek seferlik işler `calismalar/`, dokümanlar
   `belgeler/`, 14+ gündür dokunulmayan biten işler `_arsiv/`. Silme önerisi yalnız boş klasörler (geri
   dönüşüm kutusuna) ve yukarıdaki koşulları tutan merge olmuş worktree'ler için. Açık PR'lı ya da
   commit'lenmemiş değişikliği olan işleri "yarım iş" diye ayrıca listele, kararı kullanıcıya bırak.
4. **Taşıma.** Claude kendi kayıtlarını (`~/.claude.json`, oturum dosyaları) uygulama açıkken güvenle
   değiştiremez. Bu yüzden taşımayı bir betik olarak hazırla: önce kuru çalıştır ve çıktıyı kullanıcıya göster;
   sonra kullanıcı Claude'u tamamen kapatıp betiği kendisi çalıştırır. Betik değiştirdiği her dosyanın yedeğini
   `<kök>/_tasima/yedek-<tarih>/` altına alır. Worktree'leri `git -C <ana-repo> worktree move` ile taşı; git'i
   taşınan klasörün içinden çalıştırma (Windows içinde işlem olan klasörü taşıtmaz). Taşıdıktan sonra yolları
   güncelle: Claude proje klasörünün adı yoldan türer (harf ve rakam dışındaki karakterler `-` olur; çok uzun
   yollarda kısaltılıp sonuna özet eklenebilir, o yüzden diskteki gerçek klasör adına bak), `.jsonl` içindeki
   `cwd` alanı, `~/.claude.json` proje anahtarları, Docker konteynerleri yeni yoldan.
5. **Doğrula.** Eski yolu gösteren kayıt kalmadı mı, git worktree listesi doğru mu, Docker ayağa kalktı mı,
   uygulamada eski oturumlar doğru grupta mı.

## Doğrula
İş bitince kullanıcıya ne taşındı, ne silindi (geri dönüşüm kutusu ya da kalıcı), ne yarım kaldı tek listede
söyle. Kalıcı bir karar çıktıysa: `munin kaydet --kind decision --add "Klasör düzeni: ..."`.
