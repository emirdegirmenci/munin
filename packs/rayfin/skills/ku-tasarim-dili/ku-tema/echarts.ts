/** ECharts bağdaştırıcısı: registerKuTheme(echarts), sonra <ReactECharts theme="ku" />. */
import { KU, KU_FONT, KU_SEQ, KU_SERIES } from './palette';

const axis = {
  axisLine: { show: true, lineStyle: { color: KU.line } },
  axisTick: { show: false },
  axisLabel: { color: KU.mute },
  splitLine: { show: true, lineStyle: { color: KU.grid } },
  splitArea: { show: false },
};

export const kuEchartsTheme = {
  color: [...KU_SERIES],
  backgroundColor: 'transparent',
  textStyle: { fontFamily: KU_FONT, color: KU.ink },
  title: { textStyle: { color: KU.ink }, subtextStyle: { color: KU.mute } },
  legend: { textStyle: { color: KU.mute }, icon: 'rect', itemWidth: 10, itemHeight: 10 },
  tooltip: { backgroundColor: KU.paper, borderColor: KU.line, textStyle: { color: KU.ink } },
  categoryAxis: { ...axis, splitLine: { show: false } },
  valueAxis: { ...axis, axisLine: { show: false } },
  visualMap: { inRange: { color: [...KU_SEQ] }, textStyle: { color: KU.mute } },
  line: { symbol: 'none', smooth: true, lineStyle: { width: 2 } },
  pie: { itemStyle: { borderColor: KU.paper, borderWidth: 2 } },
};

/** echarts modülünü verin: registerKuTheme(echarts) → 'ku' */
export function registerKuTheme(echarts: { registerTheme: (name: string, theme: object) => void }): 'ku' {
  echarts.registerTheme('ku', kuEchartsTheme);
  return 'ku';
}
