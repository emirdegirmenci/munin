# ku-tema

KU renkleri, tek dosyada (`palette.ts`), her kütüphane için ayrı bağdaştırıcıyla. Klasör bağımsızdır:
galeriden hiçbir şey içe aktarmaz, olduğu gibi başka projeye kopyalanabilir (yalnız kullandığınız
kütüphanenin bağdaştırıcısını alın; `palette.ts` hepsinde gerekli).

**Kurallar:** kategorik renkler sabit sırada (`KU_SERIES`), döngü yok, 7'yi aşarsa “Diğer” = `KU.na`.
Durum renkleri (`KU_STATUS`) seri olarak kullanılmaz. Açık zeminde turkuaz ve amber 3:1 altında:
bu serilerde doğrudan etiket ya da tablo verin. Koyu zeminde `KU_SERIES_DARK` kullanın.

## Recharts
```tsx
import { kuAxis, kuGrid, kuTooltip, kuRechartsColors as C } from './ku-tema/recharts';
<BarChart data={d}><CartesianGrid {...kuGrid} /><XAxis dataKey="ay" {...kuAxis} /><Tooltip {...kuTooltip} />
  <Bar dataKey="eposta" fill={C[0]} /><Bar dataKey="intranet" fill={C[1]} /></BarChart>
```

## Nivo
```tsx
import { kuNivoColors, kuNivoTheme, kuNivoSequential } from './ku-tema/nivo';
<ResponsiveBar theme={kuNivoTheme} colors={kuNivoColors} … />
<ResponsiveHeatMap theme={kuNivoTheme} colors={kuNivoSequential} … />
```

## ECharts
```tsx
import * as echarts from 'echarts';
import { registerKuTheme } from './ku-tema/echarts';
const theme = registerKuTheme(echarts); // 'ku'
<ReactECharts theme={theme} option={…} />
```

## Chart.js
```ts
import { Chart } from 'chart.js';
import { applyKuDefaults, kuChartjsColors as C, kuAlpha } from './ku-tema/chartjs';
applyKuDefaults(Chart);
datasets: [{ data, backgroundColor: C[0] }, { data, borderColor: C[0], backgroundColor: kuAlpha(C[0], 0.12) }]
```

## MUI / MUI X Charts
```tsx
import { createTheme, ThemeProvider } from '@mui/material';
import { kuMuiThemeOptions, kuMuiChartColors } from './ku-tema/mui';
<ThemeProvider theme={createTheme(kuMuiThemeOptions)}><BarChart colors={kuMuiChartColors} … /></ThemeProvider>
```

## Mantine / Mantine Charts
```tsx
import { kuMantineTheme, kuMantineSeries as S } from './ku-tema/mantine';
<MantineProvider theme={kuMantineTheme}>   {/* primaryColor 'ku', ayrıca 'kublue' */}
  <BarChart series={[{ name: 'eposta', color: S[0] }]} … />
</MantineProvider>
```

## Tremor v3
```css
/* Tailwind girişi */
@import 'tailwindcss';
@import './ku-tema/tailwind.css';           /* --color-kublue … ve marka kırmızısı */
@source inline('{bg,fill,stroke,text,border,ring}-{kublue,kuteal,kuamber,kuviolet,kured,kugold,kunavy}');
```
```tsx
import { kuTremorColors } from './ku-tema/tremor';
<BarChart colors={kuTremorColors.slice(0, 3)} … />
```
Yalnız temel renk adı kabul eden bileşenler (ProgressBar, CategoryBar, BadgeDelta) için Tailwind'de
`blue/cyan/violet/emerald/rose` adlarını KU'ya eşleyin (örnek: `src/styles/tremor.css`).

## visx
```tsx
import { kuOrdinal, kuSequential, kuVisxTick, kuVisxGrid } from './ku-tema/visx';
const color = kuOrdinal(['eposta', 'intranet', 'mobil']);
const heat = kuSequential(maxValue);           // <rect fill={heat(v)} />
<AxisBottom tickLabelProps={kuVisxTick} /> <GridRows stroke={kuVisxGrid.stroke} … />
```

## Tailwind v4 / Konsta UI
```css
@import 'tailwindcss';
@import 'konsta/react/theme.css';
@import './ku-tema/tailwind.css';   /* bg-ku-red, text-ku-ink, fill-ku-1…7, --color-brand-primary = KU kırmızısı */
```

## Mermaid
```ts
import mermaid from 'mermaid';
import { kuMermaidConfig, kuMermaidClassDefs } from './ku-tema/mermaid';
mermaid.initialize(kuMermaidConfig);
const src = `flowchart TB\n A[Kaynak]:::src --> B[(Fabric)]:::fab --> C([Yönetici]):::out\n${kuMermaidClassDefs}`;
```

## React Flow
```tsx
import { kuFlowNode, kuFlowEdge, kuFlowArrowColor, kuFlowBackground } from './ku-tema/reactflow';
nodes: [{ id: 'a', data: { label: 'Kaynak' }, style: kuFlowNode.source, … }]
edges: [{ id: 'e', source: 'a', target: 'b', markerEnd: { type: MarkerType.ArrowClosed, color: kuFlowArrowColor }, ...kuFlowEdge }]
<Background color={kuFlowBackground.color} bgColor={kuFlowBackground.bg} />
```

## İkonlar (lucide / phosphor / tabler / heroicons)
```tsx
import { kuIconSize, kuIconStroke, kuIconColor } from './ku-tema/icons';
<span style={{ color: kuIconColor.active }}><Bell size={kuIconSize.md} strokeWidth={kuIconStroke.regular} /></span>
```
İkonlar `currentColor` kullanır; renk kapsayıcıdan gelir.

## HeroUI v2
```ts
// hero.ts (Tailwind eklentisi: @plugin './hero.ts')
import { heroui } from '@heroui/react';
import { kuHeroUiConfig } from './ku-tema/heroui';
export default heroui(kuHeroUiConfig);
```

## Doğrulama
`validate_palette.js` sonuçları (2026-12-09):
- Açık (`#ffffff`), `KU_SERIES[0..4]`: tüm kontroller geçti; turkuaz 2,15:1 ve amber 2,05:1 kontrast UYARISI (etiket gerekli).
- Koyu (`#1a1a1f`), özgün renkler: BAŞARISIZ (turkuaz/amber/kırmızı açıklık bandı dışı, mavi/kırmızı 3:1 altı) →
  `KU_SERIES_DARK` (#3f86e0, #16a8a2, #d18f00, #8a6ff0, #e04a5e): tüm kontroller geçti.
- 7 renk: altın `#83754e` kroma 0,058 (gri okunur) → 6. ve 7. renk yalnız zorunluysa.
- Sıralı mavi: tek ton ve monoton geçti; en açık adım `#cce3fd` beyaz zeminde 1,31:1 → boş/0 hücrede `KU.grid` kullanın.
