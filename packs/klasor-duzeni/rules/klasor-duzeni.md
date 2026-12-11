# Klasör düzeni kuralları

## Tek kök
Kullanıcının bütün projeleri tek bir kök klasörde durur (örnek: Windows'ta `C:\Projeler`, macOS/Linux'ta
`~/projeler`). Kök bilinmiyorsa ilk yeni projede kullanıcıya hangi klasörü istediğini sor; cevabı
`munin kaydet --kind preference --add "Proje kökü: <yol>"` ile kaydet. Masaüstü ya da OneDrive/iCloud gibi eşitlenen klasörler kök olarak önerilmez:
eşitleme ve virüs taraması binlerce küçük dosyada yavaşlatır.

## Nereye ne
- Repo ya da süren uygulama: `<kök>/<kısa-ad>` (boşluk ve Türkçe karakter yerine `-`)
- Git worktree: `<kök>/wt/<repo>-<kısa-ad>`
- Tek seferlik analiz: `<kök>/calismalar/`, doküman: `<kök>/belgeler/`, biten iş: `<kök>/_arsiv/`

## Worktree
PR'ı merge olan worktree; commit'lenmemiş değişikliği yoksa, yerel HEAD PR'ın son commit'iyle aynıysa,
yok sayılmış dosyaları yalnız önbellekse (`.env`, yerel veri yoksa) ve oturum o klasörde çalışmıyorsa
kullanıcıya bir kez sorulup kaldırılır (`git worktree remove`, kalıcıdır; dal kalır). Biri tutmuyorsa
silinmez, kullanıcıya söylenir. Ayrıntı: `klasor-duzeni` skill'i.

## Dizin
Yeni proje, worktree ya da taşıma olunca kökteki dizin notu aynı oturumda güncellenir.
