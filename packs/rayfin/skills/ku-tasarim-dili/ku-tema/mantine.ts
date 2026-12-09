/** Mantine bağdaştırıcısı: 'ku' (kırmızı) ve 'kublue' ton tabloları; birincil renk 'ku'. Grafik serileri hex olarak verilir. */
import type { MantineColorsTuple, MantineThemeOverride } from '@mantine/core';
import { KU, KU_FONT, KU_SERIES, shades } from './palette';

export const kuMantineTheme: MantineThemeOverride = {
  primaryColor: 'ku',
  primaryShade: 6,
  colors: {
    ku: shades(KU.red) as unknown as MantineColorsTuple,
    kublue: shades(KU_SERIES[0]) as unknown as MantineColorsTuple,
  },
  fontFamily: KU_FONT,
  headings: { fontFamily: KU_FONT },
  defaultRadius: 'sm',
  black: KU.ink,
};

/** @mantine/charts serilerinde: series={[{ name: 'x', color: kuMantineSeries[0] }]} */
export const kuMantineSeries: string[] = [...KU_SERIES];
