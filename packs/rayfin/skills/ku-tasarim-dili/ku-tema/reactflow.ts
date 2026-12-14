/** React Flow bağdaştırıcısı: rol başına düğüm stili, kenar ve arka plan. */
import type { CSSProperties } from 'react';
import { KU, KU_FONT, KU_SERIES, mix } from './palette';

const node = (accent: string): CSSProperties => ({
  background: mix(accent, '#ffffff', 0.88),
  border: `1px solid ${accent}`,
  borderLeft: `4px solid ${accent}`,
  borderRadius: 4,
  color: KU.ink,
  fontFamily: KU_FONT,
  fontSize: 13,
  padding: 10,
  width: 190,
});

export const kuFlowNode = {
  source: node(KU_SERIES[0]),
  platform: node('#139a93'),
  app: node(KU_SERIES[2]),
  person: node(KU.red),
};

export const kuFlowEdge = { style: { stroke: KU.mute, strokeWidth: 1.5 }, labelStyle: { fill: KU.ink, fontSize: 11 } };
export const kuFlowArrowColor = KU.mute;
export const kuFlowBackground = { color: KU.line, bg: KU.mist };
