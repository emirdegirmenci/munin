# Kütüphane kataloğu (23)

Hepsi aynı sahte veriyle, **KU renkleriyle** çizildi. Görsel: `gorseller/NN-<id>.jpg`; çalışan örnek kod:
`ornekler/` (dosya adı tabloda). Örnekler aynı klasördeki `./data`, `./mode`, `./Shell`, `./AppleBase`,
`./IconGrid` ile `../../ku-tema/*` ve (KU kurumsal) `../../kutuphane/*` yollarını kullanır; projeye
kopyalarken bu dosyaları da al ya da yolları düzelt. Sürümler: `ornekler/package.ornek.json`
(galeri React 18'e sabitlendi çünkü Tremor 3 React 18 ister; Tremor yoksa Mantine 9 / HeroUI 3 ile React 19 kullan).
Haftalık indirme: npm, 1–7 Aralık 2026.

**Seçim kuralı:** varsayılan KU kurumsal (12). Başka biri gerekiyorsa 2–4 adayın görselini kullanıcıya göster,
seçtir; renkler her durumda `ku-tema/` uyarlayıcısından.


## Apple tarzı (resmî Apple kütüphanesi yok; temalar)

| # | Kütüphane | Paket | Lisans | Haftalık | Tarz | Neye iyi | Neye kötü | Görsel |
|---|---|---|---|---|---|---|---|---|
| 1 | Apple sade — shadcn/ui yaklaşımı (Recharts + Tailwind) | `recharts + tailwindcss` | MIT | 73.129.431 | Bol boşluk, 14px köşe, ince ızgara; KU veri renkleri, vurgu KU kırmızısı. | Sakin, okunaklı; shadcn/ui chart bileşenleriyle aynı temel (Recharts). | Hazır bileşen yok, kartları ve renkleri siz kurarsınız. | [01-apple-sade.jpg](gorseller/01-apple-sade.jpg) |
| 2 | Apple koyu / cam (Recharts + Tailwind) | `recharts + tailwindcss` | MIT | 73.129.431 | Koyu macOS havası, cam kartlar; KU renkleri koyu zemin için açıklık ayarlı. | Sunumda etkileyici; büyük ekranda ve koyu odada iyi. | Yazıcıya ve projeksiyona zayıf; cam efekti eski donanımda yavaş. | [02-apple-koyu.jpg](gorseller/02-apple-koyu.jpg) |
| 3 | Konsta UI — iOS teması (mobil / iPad) | `konsta` | MIT | 25.049 | iOS ayarlar ekranı görünümü; liste, blok başlığı, segment düğme. Grafikler Recharts. | Mobil yönetici ekranı için hızlı iOS hissi; Tailwind v4 ile çalışır. | Masaüstü pano bileşeni yok; grafik kütüphanesi ayrıca gerekir. | [03-konsta-ios.jpg](gorseller/03-konsta-ios.jpg) |

## Grafik kütüphaneleri

| # | Kütüphane | Paket | Lisans | Haftalık | Tarz | Neye iyi | Neye kötü | Görsel |
|---|---|---|---|---|---|---|---|---|
| 4 | Recharts (varsayılan görünüm) | `recharts` | MIT | 73.129.431 | Kütüphanenin varsayılan düzeni (kesikli ızgara, lejant); renkler KU. | En yaygın React grafik kütüphanesi; bileşen tabanlı, kolay. | Varsayılan görünüm sıradan; çok büyük veri setinde SVG yavaşlar. | [04-recharts.jpg](gorseller/04-recharts.jpg) |
| 5 | Tremor (@tremor/react) | `@tremor/react` | Apache-2.0 | 556.969 | Hazır pano kartları ve grafikler; Tailwind tabanlı. | Pano için en hızlı başlangıç; KPI, rozet, liste hazır. | v3 React 18 ister (projeyi React 18’e sabitledik); Tailwind v3 için yazılmış, v4’te tema elle tanımlandı. | [05-tremor.jpg](gorseller/05-tremor.jpg) |
| 6 | Mantine Charts | `@mantine/charts + @mantine/core` | MIT | 626.626 | Mantine temasıyla uyumlu, Recharts üzerine ince sarmalayıcı. | Mantine kullanılıyorsa tek tema, iyi dokümantasyon. | Mantine 9 React 19 ister; React 18 nedeniyle 8.3 kullanıldı. | [06-mantine-charts.jpg](gorseller/06-mantine-charts.jpg) |
| 7 | MUI X Charts (ücretsiz MIT katmanı) | `@mui/x-charts + @mui/material` | MIT (Pro/Premium ayrı) | 1.952.770 | Material Design; MUI kartları ve tipografisi. | MUI kullanan ekip için doğal; erişilebilirlik iyi. | Isı haritası ve bazı özellikler Pro (ücretli); paket ağır. | [07-mui-x-charts.jpg](gorseller/07-mui-x-charts.jpg) |
| 8 | Apache ECharts | `echarts + echarts-for-react` | Apache-2.0 | 11.859.004 | Canvas; zengin etkileşim, yakınlaştırma, büyük veri. | En geniş grafik çeşidi, büyük veri, harita. | React’e sarmalayıcıyla bağlanır; seçenek nesnesi büyük, paket ağır. | [08-echarts.jpg](gorseller/08-echarts.jpg) |
| 9 | Nivo | `@nivo/bar, line, pie, heatmap` | MIT | 2.280.994 | d3 tabanlı, yumuşak hazır temalar; SVG/Canvas. | Güzel varsayılanlar, ısı haritası dahil çok tür. | Her grafik ayrı paket; sabit yükseklikli kap ister. | [09-nivo.jpg](gorseller/09-nivo.jpg) |
| 10 | visx (Airbnb) | `@visx/*` | MIT | 12.818.671 | Düşük seviye d3 yapı taşları; elle, minimal stil. | Tam kontrol, küçük paket, özel tasarım için ideal. | Eksen, lejant, ipucu hepsini siz yazarsınız; geliştirme süresi uzun. | [10-visx.jpg](gorseller/10-visx.jpg) |
| 11 | Chart.js | `chart.js + react-chartjs-2` | MIT | 19.143.774 | Canvas; tanıdık, hafif animasyonlu varsayılanlar. | Hafif, çok yaygın, hızlı. | Canvas olduğu için CSS ile stil yok; ısı haritası eklenti ister. | [11-chartjs.jpg](gorseller/11-chartjs.jpg) |
| 12 | KU kurumsal (mevcut pano bileşenleri) | `— (kurum içi kod, bağımlılıksız SVG)` | Kurum içi | — | Kırmızı #a6192e şerit, beyaz yüzey, ince çizgi, gölge yok. | Kurumsal kimlikle birebir; bağımlılık yok, küçük. | Bakımı bizde; yeni grafik türü eklemek elle iş. | [12-ku-kurumsal.jpg](gorseller/12-ku-kurumsal.jpg) |

## İkon setleri

| # | Kütüphane | Paket | Lisans | Haftalık | Tarz | Neye iyi | Neye kötü | Görsel |
|---|---|---|---|---|---|---|---|---|
| 13 | Lucide | `lucide-react` | ISC | 150.464.256 | İnce çizgisel, 24px ızgara; shadcn/ui’nin varsayılan seti. | Çok geniş set, tutarlı çizgi kalınlığı, ağaç sallama iyi. | Tek stil (yalnız çizgi). | [13-lucide.jpg](gorseller/13-lucide.jpg) |
| 14 | Phosphor | `@phosphor-icons/react` | MIT | 8.541.130 | 6 ağırlık: thin, light, regular, bold, fill, duotone. | Ağırlık seçeneği zengin; Apple’a en yakın his. | Paket büyük; doğru içe aktarma gerekir. | [14-phosphor.jpg](gorseller/14-phosphor.jpg) |
| 15 | Tabler Icons | `@tabler/icons-react` | MIT | 5.874.884 | 5000+ çizgisel ikon, 2px çizgi. | En geniş ücretsiz set; pano/veri ikonları bol. | Çok sayıda benzer ikon, seçim zor. | [15-tabler.jpg](gorseller/15-tabler.jpg) |
| 16 | Heroicons | `@heroicons/react` | MIT | 6.355.388 | Tailwind ekibinin seti; outline ve solid. | Tailwind ile uyumlu, temiz. | Set küçük (~300); bazı pano ikonları yok. | [16-heroicons.jpg](gorseller/16-heroicons.jpg) |

## Diyagram / şema

| # | Kütüphane | Paket | Lisans | Haftalık | Tarz | Neye iyi | Neye kötü | Görsel |
|---|---|---|---|---|---|---|---|---|
| 17 | React Flow (@xyflow/react) | `@xyflow/react` | MIT | 24.812.348 | Etkileşimli düğüm-kenar diyagramı; sürükle, yakınlaştır. | Etkileşimli veri akışı / iş akışı ekranları için en iyisi. | Otomatik yerleşim yok (dagre/elk ayrıca gerekir). | [17-react-flow.jpg](gorseller/17-react-flow.jpg) |
| 18 | Mermaid | `mermaid` | MIT | 31.008.431 | Metinden diyagram: akış şeması ve sıralama diyagramı. | Metin olarak sürümlenir; dokümana gömülür, otomatik yerleşim. | Görünüm üzerinde sınırlı kontrol; paket çok büyük. | [18-mermaid.jpg](gorseller/18-mermaid.jpg) |
| 19 | Excalidraw (el çizimi tarzı) | `@excalidraw/excalidraw` | MIT | 2.003.530 | El çizimi görünümlü beyaz tahta; düzenlenebilir. | Fikir aşaması ve atölye için samimi görünüm; düzenlenebilir. | Ağır (MB’larca); resmî raporda gayriciddi durabilir. | [19-excalidraw.jpg](gorseller/19-excalidraw.jpg) |

## UI kitleri

| # | Kütüphane | Paket | Lisans | Haftalık | Tarz | Neye iyi | Neye kötü | Görsel |
|---|---|---|---|---|---|---|---|---|
| 20 | shadcn/ui tarzı (Radix + Tailwind) | `@radix-ui/* + tailwindcss` | MIT | 77.496.194 | Kopyala-yapıştır bileşenler; Radix erişilebilirliği, nötr tema. | Kod sizde, tam özelleştirme; ekosistemde çok popüler. | Paket değil, bakım sizde; tutarlılık disiplin ister. | [20-shadcn-ui.jpg](gorseller/20-shadcn-ui.jpg) |
| 21 | Mantine (UI) | `@mantine/core` | MIT | 4.245.748 | 100+ hazır bileşen, kendi CSS’i, sakin tema. | Tablo, form, tarih seçici hazır; hızlı üretim. | Kendi stil sistemi; Tailwind ile karışık kullanım özen ister. | [21-mantine-ui.jpg](gorseller/21-mantine-ui.jpg) |
| 22 | Tremor blokları | `@tremor/react` | Apache-2.0 | 556.969 | Pano odaklı kart, tablo, rozet, ilerleme çubuğu. | KPI ve tablo blokları pano için hazır. | v3 bakım modunda; yeni sürüm kopyala-yapıştır modeline geçti. | [22-tremor-blocks.jpg](gorseller/22-tremor-blocks.jpg) |
| 23 | HeroUI (eski NextUI) v2 | `@heroui/react` | MIT | 1.193.114 | Yumuşak köşeler, canlı renkler, framer-motion animasyonları. | Göz alıcı, modern; Tailwind v4 eklentisi. | v3 React 19 ister; React 18 nedeniyle v2.8 kullanıldı. framer-motion ağır. | [23-heroui.jpg](gorseller/23-heroui.jpg) |

## Örnek kod dosyaları

`AppleBase.tsx`, `AppleKoyu.tsx`, `AppleSade.tsx`, `ChartjsDash.tsx`, `EchartsDash.tsx`, `ExcalidrawDemo.tsx`, `FlowDemo.tsx`, `HeroUiDemo.tsx`, `IconGrid.tsx`, `IconsHeroicons.tsx`, `IconsLucide.tsx`, `IconsPhosphor.tsx`, `IconsTabler.tsx`, `KonstaIos.tsx`, `KuKurumsal.tsx`, `MantineCharts.tsx`, `MantineUi.tsx`, `MermaidDemo.tsx`, `MuiCharts.tsx`, `NivoDash.tsx`, `RechartsPlain.tsx`, `ShadcnUi.tsx`, `Shell.tsx`, `TremorBlocks.tsx`, `TremorDash.tsx`, `VisxDash.tsx`
