/**
 * İkon bağdaştırıcısı (lucide / phosphor / tabler / heroicons). İkonlar kendi rengini taşımaz:
 * `currentColor` kullanır, rengi kapsayıcının `color`'ından alır. Boyut ve çizgi belirteçleri tüm setlerde aynı.
 */
import { KU } from './palette';

export const kuIconSize = { sm: 16, md: 20, lg: 24, xl: 32 } as const;
export const kuIconStroke = { thin: 1.5, regular: 1.75, bold: 2 } as const;

export const kuIconColor = {
  default: KU.ink,
  muted: KU.mute,
  active: KU.red,
  activeBg: '#f6e3e6',
  onRed: '#ffffff',
} as const;
