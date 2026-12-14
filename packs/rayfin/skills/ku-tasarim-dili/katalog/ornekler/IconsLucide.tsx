import { Bell, Calendar, ChartColumn, Download, Funnel, LayoutDashboard, Mail, Megaphone, Search, Settings, TrendingUp, Users, type LucideIcon } from 'lucide-react';
import { IconGrid } from './IconGrid';

const SET: LucideIcon[] = [LayoutDashboard, Megaphone, Mail, Calendar, Users, ChartColumn, TrendingUp, Funnel, Search, Bell, Settings, Download];

export default function IconsLucide() {
  return (
    <IconGrid
      name="Lucide"
      pkg="lucide-react"
      note="Tek stil (çizgi); çizgi kalınlığı ayarlanabilir"
      icons={SET.map((I) => (s: number) => <I size={s} />)}
      variants={[1, 1.5, 2, 2.5].map((w) => ({ label: `strokeWidth ${w}`, icons: SET.map((I, i) => <I key={i} size={24} strokeWidth={w} />) }))}
    />
  );
}
