import {
  ArrowDownTrayIcon,
  ArrowTrendingUpIcon,
  BellIcon,
  CalendarIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  EnvelopeIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  MegaphoneIcon,
  Squares2X2Icon,
  UsersIcon,
} from '@heroicons/react/24/outline';
import * as S from '@heroicons/react/24/solid';
import * as M from '@heroicons/react/20/solid';
import type { ComponentType, SVGProps } from 'react';
import { IconGrid } from './IconGrid';

type I = ComponentType<SVGProps<SVGSVGElement>>;
const OUT: I[] = [Squares2X2Icon, MegaphoneIcon, EnvelopeIcon, CalendarIcon, UsersIcon, ChartBarIcon, ArrowTrendingUpIcon, FunnelIcon, MagnifyingGlassIcon, BellIcon, Cog6ToothIcon, ArrowDownTrayIcon];
const SOL: I[] = [S.Squares2X2Icon, S.MegaphoneIcon, S.EnvelopeIcon, S.CalendarIcon, S.UsersIcon, S.ChartBarIcon, S.ArrowTrendingUpIcon, S.FunnelIcon, S.MagnifyingGlassIcon, S.BellIcon, S.Cog6ToothIcon, S.ArrowDownTrayIcon];
const MINI: I[] = [M.Squares2X2Icon, M.MegaphoneIcon, M.EnvelopeIcon, M.CalendarIcon, M.UsersIcon, M.ChartBarIcon, M.ArrowTrendingUpIcon, M.FunnelIcon, M.MagnifyingGlassIcon, M.BellIcon, M.Cog6ToothIcon, M.ArrowDownTrayIcon];

export default function IconsHeroicons() {
  return (
    <IconGrid
      name="Heroicons"
      pkg="@heroicons/react"
      note="outline 24, solid 24, mini 20; boyut width/height ile verilir"
      icons={OUT.map((C) => (s: number) => <C width={s} height={s} />)}
      variants={[
        { label: 'outline 24', icons: OUT.map((C, i) => <C key={i} width={24} height={24} />) },
        { label: 'solid 24', icons: SOL.map((C, i) => <C key={i} width={24} height={24} />) },
        { label: 'mini 20', icons: MINI.map((C, i) => <C key={i} width={20} height={20} />) },
      ]}
    />
  );
}
