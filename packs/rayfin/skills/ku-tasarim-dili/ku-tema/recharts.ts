/** Recharts bağdaştırıcısı: renkler + eksen/ızgara/ipucu prop'ları (<XAxis {...kuAxis} /> gibi yayılır). */
import { KU, KU_FONT, KU_SERIES, KU_SERIES_DARK } from './palette';

export const kuRechartsColors = KU_SERIES;
export const kuRechartsColorsDark = KU_SERIES_DARK;

export const kuAxis = {
  tick: { fill: KU.mute, fontSize: 11, fontFamily: KU_FONT },
  axisLine: false,
  tickLine: false,
} as const;

export const kuGrid = { stroke: KU.grid, vertical: false } as const;

export const kuTooltip = {
  contentStyle: {
    background: KU.paper,
    border: `1px solid ${KU.line}`,
    borderRadius: 4,
    color: KU.ink,
    fontSize: 12,
    fontFamily: KU_FONT,
    boxShadow: 'none',
  },
  labelStyle: { color: KU.ink, fontWeight: 600 },
  cursor: { fill: 'rgba(32,31,43,0.04)' },
} as const;

export const kuLegend = {
  wrapperStyle: { fontSize: 12, color: KU.mute, fontFamily: KU_FONT },
  iconType: 'square' as const,
  iconSize: 10,
};
