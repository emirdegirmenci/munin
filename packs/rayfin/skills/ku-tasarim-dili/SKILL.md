---
name: ku-tasarim-dili
description: Use when building or restyling a dashboard, report page, KPI screen, chart, icon set, diagram or UI kit choice (React/TSX, HTML, Rayfin/Fabric app) for Koç Üniversitesi or in its corporate look, when someone asks for an "Apple gibi sade", "yönetici panosu", "KU renkleri" design, or asks which chart/icon/diagram library to use. Ships the KU palette for 20+ libraries, a visual catalog to let the user pick, and a ready KU component library.
---

# KU tasarım dili, tema ve kütüphane kataloğu

Yönetici panoları için denenmiş görsel dil: ilk bakışta anlaşılır, sade (Apple sunumları kadar), tek renk
değil. **Kütüphane değişebilir, renkler hep KU'dan gelir.**

## Karar akışı (her pano / grafik işinde)
0. **Hedef masaüstü web** (aksi söylenmedikçe): düzeni 1280–1920 px için kur. Mobil öncelikli tasarım,
   Konsta iOS ya da dokunmatik bileşen yalnız kullanıcı mobil/tablet isterse.
1. **Varsayılan: KU kütüphanesi** (`kutuphane/`): bağımlılıksız, kurumsal kimlikle birebir. İstek bunu
   karşılıyorsa başka kütüphane ekleme.
2. **Çeşitlilik gerekiyorsa** (KU'da olmayan grafik türü, büyük veri, diyagram, ikon, mobil, hazır UI
   takımı) `katalog/katalog.md`'den uygun kütüphaneyi seç. Seçimi kendin yapabilirsin; istek belirsizse ya da
   görsel tarz kullanıcı için önemliyse **örnek görselleri göster ve seçtir**: katalogdaki 2–4 adayın
   `katalog/gorseller/*.jpg` dosyalarını kullanıcıya gönder (ekran görüntüsü/dosya olarak), her biri için
   tek satır "neye iyi / neye kötü", sonra "hangisi?" diye sor.
3. **Hangi kütüphane seçilirse seçilsin renkler KU:** `ku-tema/` içindeki o kütüphanenin uyarlayıcısını
   kullan (Nivo'nun turuncu şeması, ECharts'ın varsayılan paleti, MUI mavisi vb. kalmaz). Düzen, grafik
   türü ve etkileşim kütüphanenin kendi tarzında kalabilir.
4. Tek projede tek grafik kütüphanesi + tek ikon seti tercih et; karıştırma.

## Renk ve düzen ilkeleri
- Çerçeve/marka KU kırmızısı `#a6192e`; veri renkleri sabit sırayla `#1b64be, #1bc5bd, #f2a600, #6a4ce2,
  #a6192e, #83754e, #0e3d7e`; bilinmiyor `#b5b5c3`; sıralı ölçek tek ton mavi `#cce3fd→#0e3d7e`; ayrışan
  kırmızı↔gri↔mavi. Renk sıraya değil varlığa bağlıdır (filtrede değişmez). Durum renkleri seri olmaz.
  Doğrulayıcı sonucu (`ku-tema/README.md`): beyaz zeminde ilk 5 renk geçer; turkuaz ve amber 3:1 altında,
  bu serilere doğrudan etiket ya da tablo ver. 6. ve 7. renk (altın, lacivert) yalnız zorunluysa. Koyu
  zeminde `KU_SERIES_DARK` kullan. Sıralı ölçekte boş/sıfır hücre için ızgara grisi `#ececf0`.
  Yeni renk eklersen paleti renk körlüğü için doğrula (dataviz skill'i varsa `validate_palette`).
- Her sayfanın üstünde 3–6 KPI (büyük sayı + tek satır bağlam), altında 4–6 grafik; sol kırmızı şerit ve
  birden çok sayfa; filtre çubuğu üstte tek satır + "Filtreleri temizle"; filtre değişince çubuklar
  0,4–0,6 sn büyüyüp küçülür, başka süs hareketi yok.
- İnce işaret, gölge yok, ince ızgara; ≥2 seride legend; her grafikte tooltip; "Belirtilmemiş" listede
  gösterilmez, dipnotta belirtilir.
- Türkçe metin düzgün ("9 Aralık 2026", "1.159", "%29,3"). AI süsü yok: degrade, emoji, parlama,
  gereksiz 3B, "✨ içgörüler" başlığı kullanma.
- Apple tarzı istenirse: bol boşluk, 12–16 px köşe, sistem yazı tipi zinciri, gri tonlar + KU kırmızısı
  vurgu (katalogda "Apple sade", "Apple koyu / cam"; "Konsta iOS" yalnız mobil istenirse).

## Lisans (üniversitede kullanım; sorun çıkmasın)
- Yalnız MIT, Apache-2.0, ISC, BSD ve yazı tiplerinde OFL lisanslı paketler. Katalogdakilerin hepsi
  bunlardan; yeni paket eklemeden önce `package.json`'daki `license` alanını kontrol et.
- **Kullanma:** Highcharts (ticari lisans), AG Charts/Grid Enterprise, MUI X Pro/Premium bileşenleri
  (yalnız ücretsiz MIT katmanı), Tremor "Premium Blocks", Apple SF Pro yazı tipini ya da SF Symbols'ü
  projeye gömmek (yalnız Apple platformları; sistem yazı tipi zincirinde adını anmak serbest).
- React Flow'daki "React Flow" ibaresini kaldırma. Apache-2.0 paketlerin NOTICE dosyalarını koru.
- Bağımlılık eklerken `npm audit` çıktısına bak; Mermaid/Excalidraw zincirindeki açıklar için güncel sürüm.

## Dosyalar
| Yol | İçerik |
|---|---|
| `kutuphane/` | KU bileşenleri: `charts.tsx` (StackedColumns, HBarList, Heatmap, DailyLine, ShareStrip, tooltip, useWidth, useCountUp), `chartsExtra.tsx` (Sparkline, CalendarHeat, Treemap), `Heat3D.tsx` (three.js), `dashboard.css` |
| `ku-tema/` | KU paleti + kütüphane başına uyarlayıcı (Recharts, Nivo, ECharts, Chart.js, MUI, Mantine, Tremor, visx, Tailwind/Konsta, Mermaid, React Flow, ikonlar, HeroUI) ve kullanım örnekleri |
| `katalog/katalog.md` | 23 kütüphane: kategori, paket, lisans, tarz, neye iyi/kötü, kurulum, örnek görsel |
| `katalog/gorseller/` | Her kütüphanenin KU renkli örnek pano görüntüsü (kullanıcıya seçtirmek için) |
| `katalog/ornekler/` | Her kütüphanenin çalışan örnek kodu (aynı sahte veriyle) |

## Bitirmeden önce
Ekran görüntüsü al ve bak: KU dışı renk kalmış mı, etiket çakışması, taşma, boş durum, 1280 px ve dar ekran.
Bütün filtre ve düğmeleri tıkla. Metni bir kez Türkçe yazım için oku.
