/** HeroUI v2 bağdaştırıcısı: Tailwind eklenti dosyasında `export default heroui(kuHeroUiConfig)`. */
import { KU, KU_SERIES, KU_STATUS, shades } from './palette';

const scale = (base: string, foreground = '#ffffff') => {
  const s = shades(base);
  return { 50: s[0], 100: s[1], 200: s[2], 300: s[3], 400: s[4], 500: s[5], 600: s[6], 700: s[7], 800: s[8], 900: s[9], DEFAULT: base, foreground };
};

export const kuHeroUiConfig = {
  themes: {
    light: {
      colors: {
        background: KU.paper,
        foreground: KU.ink,
        primary: scale(KU.red),
        secondary: scale(KU_SERIES[0]),
        success: scale(KU_STATUS.good),
        warning: scale(KU_STATUS.warn, KU.ink),
        danger: scale(KU_STATUS.critical),
        focus: KU.red,
      },
      layout: { radius: { small: '4px', medium: '6px', large: '8px' } },
    },
  },
};
