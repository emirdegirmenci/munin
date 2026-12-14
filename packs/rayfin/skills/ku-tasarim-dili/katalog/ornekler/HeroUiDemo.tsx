import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Chip,
  HeroUIProvider,
  Input,
  Progress,
  Select,
  SelectItem,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
  Tabs,
} from '@heroui/react';
import { Download, Plus, Search } from 'lucide-react';
import { KPI_LIST, MONTHS, SUBTITLE, TITLE, TOTAL, departments } from './data';
import { SHOT } from './mode';
import '../styles/heroui.css';

const trends = [12, 4, -3, 9, 1, -6];

export default function HeroUiDemo() {
  return (
    <HeroUIProvider disableAnimation={SHOT}>
      <main className="min-h-screen bg-default-50 px-9 py-6 text-foreground">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold">{TITLE}</h1>
            <p className="text-small text-default-500">{SUBTITLE} · @heroui/react v2</p>
          </div>
          <div className="flex gap-2">
            <Button variant="bordered" startContent={<Download size={16} />}>
              Dışa aktar
            </Button>
            <Button color="primary" startContent={<Plus size={16} />}>
              Yeni duyuru
            </Button>
          </div>
        </div>

        <Tabs aria-label="Bölümler" color="primary" radius="full" className="mb-4">
          <Tab key="genel" title="Genel bakış" />
          <Tab key="kanal" title="Kanallar" />
          <Tab key="birim" title="Birimler" />
          <Tab key="rapor" title="Raporlar" />
        </Tabs>

        <div className="mb-4 grid grid-cols-4 gap-4">
          {KPI_LIST.map((k, i) => (
            <Card key={k.key} shadow="sm">
              <CardBody className="gap-1 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-small text-default-500">{k.label}</span>
                  <Chip size="sm" variant="flat" color={i === 2 ? 'danger' : 'success'}>
                    {['+8,2%', '+1,4%', '−2,1%', '+0,6%'][i]}
                  </Chip>
                </div>
                <span className="text-3xl font-bold">{k.value}</span>
                <Progress aria-label={k.label} size="sm" value={[100, 62, 59, 12][i]} color="primary" className="mt-2" />
              </CardBody>
            </Card>
          ))}
        </div>

        <Card shadow="sm" className="mb-4">
          <CardBody className="flex flex-row flex-wrap items-center gap-3 p-4">
            <Input aria-label="Ara" placeholder="Duyuru ara…" startContent={<Search size={16} />} className="max-w-[260px]" size="sm" />
            <Select aria-label="Kanal" defaultSelectedKeys={['tum']} className="max-w-[180px]" size="sm">
              {['tum', 'E-posta', 'İntranet', 'Mobil uygulama'].map((c) => (
                <SelectItem key={c}>{c === 'tum' ? 'Tüm kanallar' : c}</SelectItem>
              ))}
            </Select>
            <Select aria-label="Ay" defaultSelectedKeys={['hepsi']} className="max-w-[140px]" size="sm">
              {['hepsi', ...MONTHS].map((m) => (
                <SelectItem key={m}>{m === 'hepsi' ? 'Nis–Ara' : m}</SelectItem>
              ))}
            </Select>
            <Switch size="sm" defaultSelected>
              Tekrarları gizle
            </Switch>
            <Checkbox size="sm">Yalnız iş günleri</Checkbox>
            <div className="ml-auto flex gap-2">
              <Button variant="light">Sıfırla</Button>
              <Button variant="flat" color="primary">
                Uygula
              </Button>
            </div>
          </CardBody>
        </Card>

        <div className="grid grid-cols-[1fr_340px] gap-4">
          <Table aria-label="Birimler" shadow="sm" isStriped>
            <TableHeader>
              <TableColumn>BİRİM</TableColumn>
              <TableColumn align="end">DUYURU</TableColumn>
              <TableColumn align="end">PAY</TableColumn>
              <TableColumn align="end">DEĞİŞİM</TableColumn>
            </TableHeader>
            <TableBody>
              {departments.map((d, i) => (
                <TableRow key={d.label}>
                  <TableCell>{d.label}</TableCell>
                  <TableCell>{d.value}</TableCell>
                  <TableCell>%{Math.round((d.value / TOTAL) * 100)}</TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color={trends[i] < 0 ? 'danger' : 'success'}>
                      {trends[i] > 0 ? '+' : '−'}
                      {Math.abs(trends[i])}%
                    </Chip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Card shadow="sm">
            <CardHeader className="flex-col items-start px-5 pt-5">
              <h3 className="font-semibold">Düğmeler</h3>
              <p className="text-small text-default-500">Varyantlar</p>
            </CardHeader>
            <CardBody className="flex flex-row flex-wrap content-start gap-2 px-5">
              <Button color="primary">Dolu</Button>
              <Button color="primary" variant="flat">
                Açık
              </Button>
              <Button color="primary" variant="bordered">
                Çerçeveli
              </Button>
              <Button color="primary" variant="light">
                Sade
              </Button>
              <Button color="primary" variant="shadow">
                Gölgeli
              </Button>
              <Button color="danger">Sil</Button>
              <Button size="sm">Küçük</Button>
              <Button isDisabled>Pasif</Button>
              <div className="mt-3 flex w-full gap-2">
                <Chip color="success" variant="dot">
                  Yayında
                </Chip>
                <Chip color="warning" variant="dot">
                  Taslak
                </Chip>
                <Chip variant="dot">Arşiv</Chip>
              </div>
            </CardBody>
          </Card>
        </div>
      </main>
    </HeroUIProvider>
  );
}
