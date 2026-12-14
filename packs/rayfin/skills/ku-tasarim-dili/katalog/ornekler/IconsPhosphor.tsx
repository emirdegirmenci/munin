import { Bell, Calendar, ChartBar, DownloadSimple, Envelope, Funnel, Gear, MagnifyingGlass, Megaphone, SquaresFour, TrendUp, Users, type Icon } from '@phosphor-icons/react';
import { IconGrid } from './IconGrid';

const SET: Icon[] = [SquaresFour, Megaphone, Envelope, Calendar, Users, ChartBar, TrendUp, Funnel, MagnifyingGlass, Bell, Gear, DownloadSimple];
const WEIGHTS = ['thin', 'light', 'bold', 'fill', 'duotone'] as const;

export default function IconsPhosphor() {
  return (
    <IconGrid
      name="Phosphor"
      pkg="@phosphor-icons/react"
      note="6 ağırlık; üstteki ızgara “regular”"
      icons={SET.map((I) => (s: number) => <I size={s} />)}
      variants={WEIGHTS.map((w) => ({ label: w, icons: SET.map((I, i) => <I key={i} size={24} weight={w} />) }))}
    />
  );
}
