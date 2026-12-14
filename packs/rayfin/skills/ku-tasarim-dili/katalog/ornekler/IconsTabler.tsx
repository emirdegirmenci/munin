import {
  IconBell,
  IconBellFilled,
  IconCalendar,
  IconCalendarFilled,
  IconChartBar,
  IconDownload,
  IconFilter,
  IconFilterFilled,
  IconLayoutDashboard,
  IconLayoutDashboardFilled,
  IconMail,
  IconMailFilled,
  IconSearch,
  IconSettings,
  IconSettingsFilled,
  IconSpeakerphone,
  IconTrendingUp,
  IconUsers,
  type Icon,
} from '@tabler/icons-react';
import { IconGrid } from './IconGrid';

const SET: Icon[] = [IconLayoutDashboard, IconSpeakerphone, IconMail, IconCalendar, IconUsers, IconChartBar, IconTrendingUp, IconFilter, IconSearch, IconBell, IconSettings, IconDownload];
const FILLED: Icon[] = [IconLayoutDashboardFilled, IconMailFilled, IconCalendarFilled, IconFilterFilled, IconBellFilled, IconSettingsFilled];

export default function IconsTabler() {
  return (
    <IconGrid
      name="Tabler Icons"
      pkg="@tabler/icons-react"
      note="Çizgi (outline) + bir kısmında dolu (filled) sürüm"
      icons={SET.map((I) => (s: number) => <I size={s} stroke={1.75} />)}
      variants={[
        { label: 'stroke 1.25', icons: SET.map((I, i) => <I key={i} size={24} stroke={1.25} />) },
        { label: 'stroke 2', icons: SET.map((I, i) => <I key={i} size={24} stroke={2} />) },
        { label: 'filled (olanlar)', icons: FILLED.map((I, i) => <I key={i} size={24} />) },
      ]}
    />
  );
}
