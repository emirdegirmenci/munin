import * as CheckboxP from '@radix-ui/react-checkbox';
import * as SelectP from '@radix-ui/react-select';
import { Slot } from '@radix-ui/react-slot';
import * as TabsP from '@radix-ui/react-tabs';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx } from 'clsx';
import { Check, ChevronDown, Download, Plus, Search } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';
import { KPI_LIST, MONTHS, SUBTITLE, TITLE, TOTAL, departments } from './data';
import '../styles/apple.css'; // Tailwind + ku-tema/tailwind.css (bg-ku-red, text-ku-ink ...)

// --- shadcn/ui'deki gibi: bileşen kodu projenin içinde, Radix + Tailwind + cva ---
const cn = (...a: Parameters<typeof clsx>) => twMerge(clsx(a));

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ku-red disabled:opacity-50 [&_svg]:size-4',
  {
    variants: {
      variant: {
        default: 'bg-ku-red text-white shadow hover:bg-ku-red-deep',
        secondary: 'bg-ku-grid text-ku-ink hover:bg-ku-line',
        outline: 'border border-ku-line bg-white shadow-sm hover:bg-ku-grid',
        ghost: 'hover:bg-ku-grid',
        destructive: 'bg-ku-red-deep text-white shadow-sm hover:bg-ku-red',
        link: 'text-ku-red underline-offset-4 hover:underline',
      },
      size: { default: 'h-9 px-4 py-2', sm: 'h-8 rounded-md px-3 text-xs', icon: 'h-9 w-9' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);
function Button({ className, variant, size, asChild, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const C = asChild ? Slot : 'button';
  return <C className={cn(buttonVariants({ variant, size }), className)} {...p} />;
}
const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn('rounded-xl border border-ku-line bg-white text-ku-ink shadow-sm', className)}>{children}</div>
);
const Badge = ({ children, variant = 'secondary' }: { children: ReactNode; variant?: 'secondary' | 'outline' | 'default' }) => (
  <span
    className={cn(
      'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold',
      variant === 'secondary' && 'bg-ku-grid text-ku-ink',
      variant === 'outline' && 'border border-ku-line text-ku-ink',
      variant === 'default' && 'bg-ku-red text-white',
    )}
  >
    {children}
  </span>
);
function Select({ value, items, label }: { value: string; items: string[]; label: string }) {
  return (
    <SelectP.Root defaultValue={value}>
      <SelectP.Trigger aria-label={label} className="flex h-9 w-[180px] items-center justify-between rounded-md border border-ku-line bg-white px-3 text-sm shadow-sm">
        <SelectP.Value />
        <SelectP.Icon>
          <ChevronDown className="size-4 opacity-50" />
        </SelectP.Icon>
      </SelectP.Trigger>
      <SelectP.Portal>
        <SelectP.Content position="popper" sideOffset={4} className="z-50 min-w-[180px] overflow-hidden rounded-md border border-ku-line bg-white p-1 text-sm shadow-md">
          <SelectP.Viewport>
            {items.map((it) => (
              <SelectP.Item key={it} value={it} className="relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 outline-none data-[highlighted]:bg-ku-grid">
                <SelectP.ItemIndicator className="absolute left-2">
                  <Check className="size-4" />
                </SelectP.ItemIndicator>
                <SelectP.ItemText>{it}</SelectP.ItemText>
              </SelectP.Item>
            ))}
          </SelectP.Viewport>
        </SelectP.Content>
      </SelectP.Portal>
    </SelectP.Root>
  );
}
function Checkbox({ label, checked }: { label: string; checked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <CheckboxP.Root defaultChecked={checked} className="grid size-4 place-items-center rounded-[4px] border border-ku-red data-[state=checked]:bg-ku-red data-[state=checked]:text-white">
        <CheckboxP.Indicator>
          <Check className="size-3" />
        </CheckboxP.Indicator>
      </CheckboxP.Root>
      {label}
    </label>
  );
}

const trends = ['+12%', '+4%', '−3%', '+9%', '+1%', '−6%'];

export default function ShadcnUi() {
  return (
    <div className="min-h-screen bg-ku-mist px-10 py-7 font-apple text-ku-ink antialiased">
      <div className="mb-5 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{TITLE}</h1>
          <p className="text-sm text-ku-mute">{SUBTITLE} · shadcn/ui yaklaşımı (Radix + Tailwind)</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Download /> Dışa aktar
          </Button>
          <Button>
            <Plus /> Yeni duyuru
          </Button>
        </div>
      </div>

      <TabsP.Root defaultValue="genel" className="mb-5">
        <TabsP.List className="inline-flex h-9 items-center rounded-lg bg-ku-grid p-1 text-ku-mute">
          {['Genel bakış', 'Kanallar', 'Birimler', 'Raporlar'].map((t, i) => (
            <TabsP.Trigger
              key={t}
              value={i === 0 ? 'genel' : t}
              className="rounded-md px-3 py-1 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-ku-ink data-[state=active]:shadow"
            >
              {t}
            </TabsP.Trigger>
          ))}
        </TabsP.List>
      </TabsP.Root>

      <div className="mb-5 grid grid-cols-4 gap-4">
        {KPI_LIST.map((k, i) => (
          <Card key={k.key} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{k.label}</span>
              <Badge variant="outline">{['+8,2%', '+1,4%', '−2,1%', '+0,6%'][i]}</Badge>
            </div>
            <div className="mt-2 text-3xl font-bold tabular-nums">{k.value}</div>
            <p className="text-xs text-ku-mute">{k.note}</p>
          </Card>
        ))}
      </div>

      <Card className="mb-5 flex flex-wrap items-center gap-3 p-4">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 size-4 text-ku-mute" />
          <input placeholder="Duyuru ara…" className="h-9 w-[260px] rounded-md border border-ku-line bg-white pl-8 pr-3 text-sm shadow-sm outline-none placeholder:text-ku-mute" />
        </div>
        <Select label="Kanal" value="Tüm kanallar" items={['Tüm kanallar', 'E-posta', 'İntranet', 'Mobil uygulama']} />
        <Select label="Ay" value="Nis–Ara" items={['Nis–Ara', ...MONTHS]} />
        <Checkbox label="Tekrarları gizle" checked />
        <Checkbox label="Yalnız iş günleri" />
        <div className="ml-auto flex gap-2">
          <Button variant="ghost">Sıfırla</Button>
          <Button variant="secondary">Uygula</Button>
        </div>
      </Card>

      <div className="grid grid-cols-[1fr_320px] gap-4">
        <Card>
          <div className="p-5 pb-2">
            <h3 className="font-semibold leading-none tracking-tight">Birimler</h3>
            <p className="mt-1 text-sm text-ku-mute">Duyuru sayısına göre sıralı</p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ku-line text-left text-ku-mute">
                <th className="h-10 px-5 font-medium">Birim</th>
                <th className="h-10 px-2 text-right font-medium">Duyuru</th>
                <th className="h-10 px-2 text-right font-medium">Pay</th>
                <th className="h-10 px-5 text-right font-medium">Değişim</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((d, i) => (
                <tr key={d.label} className="border-b border-ku-grid last:border-0 hover:bg-ku-mist">
                  <td className="px-5 py-2.5 font-medium">{d.label}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums">{d.value}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-ku-mute">%{Math.round((d.value / TOTAL) * 100)}</td>
                  <td className="px-5 py-2.5 text-right">
                    <Badge variant={trends[i].startsWith('−') ? 'outline' : 'secondary'}>{trends[i]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold">Düğmeler</h3>
          <p className="mb-4 text-sm text-ku-mute">Varyantlar</p>
          <div className="flex flex-wrap gap-2">
            <Button>Birincil</Button>
            <Button variant="secondary">İkincil</Button>
            <Button variant="outline">Çerçeveli</Button>
            <Button variant="ghost">Hayalet</Button>
            <Button variant="destructive">Sil</Button>
            <Button variant="link">Bağlantı</Button>
            <Button size="sm">Küçük</Button>
            <Button disabled>Pasif</Button>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Badge variant="default">Yayında</Badge>
            <Badge>Taslak</Badge>
            <Badge variant="outline">Arşiv</Badge>
          </div>
        </Card>
      </div>
    </div>
  );
}
