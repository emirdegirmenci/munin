/** visx bağdaştırıcısı: @visx/scale için KU aralıkları ve eksen/ızgara stilleri. */
import { scaleOrdinal, scaleQuantize } from '@visx/scale';
import { KU, KU_FONT, KU_SEQ, KU_SERIES } from './palette';

/** Kategorik: alan sırasıyla KU renkleri, fazlası KU.na. */
export function kuOrdinal<D extends string>(domain: D[]) {
  return scaleOrdinal<D, string>({ domain, range: KU_SERIES.slice(0, domain.length), unknown: KU.na });
}

/** Sıralı: 0..max → 7 adımlı KU mavisi. */
export function kuSequential(max: number) {
  return scaleQuantize<string>({ domain: [0, max], range: [...KU_SEQ] });
}

export const kuVisxTick = { fill: KU.mute, fontSize: 11, fontFamily: KU_FONT };
export const kuVisxGrid = { stroke: KU.grid };
