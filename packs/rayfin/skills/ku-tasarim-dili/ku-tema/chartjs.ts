/** Chart.js bağdaştırıcısı: applyKuDefaults(Chart) global varsayılanları KU'ya çeker; veri kümesi renkleri kuChartjsColors'tan. */
import { KU, KU_FONT, KU_SERIES } from './palette';

export const kuChartjsColors = KU_SERIES;

/** Saydamlıklı rgba (alan dolguları için). */
export function kuAlpha(hex: string, a: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

interface ChartLike {
  defaults: {
    color: unknown;
    borderColor: unknown;
    backgroundColor: unknown;
    font: { family?: string; size?: number };
    scale: { grid: { color?: unknown } };
    plugins: { legend: { labels: { boxWidth?: number; boxHeight?: number } }; tooltip: object };
  };
}

export function applyKuDefaults(Chart: ChartLike): void {
  const d = Chart.defaults;
  d.color = KU.mute;
  d.borderColor = KU.grid;
  d.backgroundColor = KU_SERIES[0];
  d.font.family = KU_FONT;
  d.font.size = 12;
  d.scale.grid.color = KU.grid;
  d.plugins.legend.labels.boxWidth = 10;
  d.plugins.legend.labels.boxHeight = 10;
  Object.assign(d.plugins.tooltip, { backgroundColor: KU.ink, titleColor: '#fff', bodyColor: '#fff', cornerRadius: 4 });
}
