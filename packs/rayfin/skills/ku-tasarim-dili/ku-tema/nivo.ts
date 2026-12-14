/** Nivo bağdaştırıcısı: theme nesnesi + renk dizisi + ısı haritası için sıralı ölçek. */
import { KU, KU_FONT, KU_SEQ, KU_SERIES } from './palette';

export const kuNivoColors: string[] = [...KU_SERIES];

/** <ResponsiveBar theme={kuNivoTheme} colors={kuNivoColors} /> */
export const kuNivoTheme = {
  background: 'transparent',
  text: { fontSize: 11, fill: KU.mute, fontFamily: KU_FONT },
  axis: {
    domain: { line: { stroke: KU.line, strokeWidth: 1 } },
    ticks: { line: { stroke: KU.line, strokeWidth: 1 }, text: { fill: KU.mute, fontSize: 11 } },
    legend: { text: { fill: KU.ink, fontSize: 12 } },
  },
  grid: { line: { stroke: KU.grid, strokeWidth: 1 } },
  legends: { text: { fill: KU.ink, fontSize: 11 } },
  labels: { text: { fill: KU.ink, fontSize: 11 } },
  tooltip: {
    container: { background: KU.paper, color: KU.ink, fontSize: 12, border: `1px solid ${KU.line}`, borderRadius: 4, boxShadow: 'none' },
  },
};

/** <ResponsiveHeatMap colors={kuNivoSequential} /> — 7 adımlı KU mavisi. */
export const kuNivoSequential = { type: 'quantize' as const, colors: [...KU_SEQ] };
