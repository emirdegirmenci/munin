import {
  Badge,
  BadgeDelta,
  Button,
  Card,
  CategoryBar,
  Flex,
  Metric,
  MultiSelect,
  MultiSelectItem,
  ProgressBar,
  Select,
  SelectItem,
  Switch,
  Tab,
  TabGroup,
  TabList,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Text,
  TextInput,
  Title,
} from '@tremor/react';
import { KPI_LIST, MONTHS, SUBTITLE, TITLE, TOTAL, channelTotals, departments } from './data';
import '../styles/tremor.css';
import { kuTremorBaseColors } from '../../ku-tema/tremor';

const trends = ['+12%', '+4%', '−3%', '+9%', '+1%', '−6%'];

export default function TremorBlocks() {
  return (
    <main className="min-h-screen bg-tremor-background-muted px-9 py-6">
      <Flex alignItems="end" className="mb-4">
        <div>
          <Title className="!text-2xl">{TITLE}</Title>
          <Text className="whitespace-nowrap">{SUBTITLE} · Tremor blokları</Text>
        </div>
        <Flex justifyContent="end" className="gap-2">
          <Button variant="secondary">Dışa aktar</Button>
          <Button>Yeni duyuru</Button>
        </Flex>
      </Flex>

      <TabGroup className="mb-4">
        <TabList variant="solid">
          <Tab>Genel bakış</Tab>
          <Tab>Kanallar</Tab>
          <Tab>Birimler</Tab>
          <Tab>Raporlar</Tab>
        </TabList>
      </TabGroup>

      <div className="mb-4 grid grid-cols-4 gap-4">
        {KPI_LIST.map((k, i) => (
          <Card key={k.key}>
            <Flex alignItems="start">
              <Text>{k.label}</Text>
              <BadgeDelta deltaType={i === 2 ? 'moderateDecrease' : 'moderateIncrease'} size="xs">
                {['+8,2%', '+1,4%', '−2,1%', '+0,6%'][i]}
              </BadgeDelta>
            </Flex>
            <Metric>{k.value}</Metric>
            <ProgressBar value={[100, 62, 59, 12][i]} color="blue" className="mt-3" />
          </Card>
        ))}
      </div>

      <Card className="mb-4 !p-4">
        <Flex className="gap-3" justifyContent="start">
          <TextInput placeholder="Duyuru ara…" className="max-w-xs" />
          <Select defaultValue="tum" className="max-w-[180px]" enableClear={false}>
            <SelectItem value="tum">Tüm kanallar</SelectItem>
            {channelTotals.map((c) => (
              <SelectItem key={c.key} value={c.key}>
                {c.label}
              </SelectItem>
            ))}
          </Select>
          <MultiSelect placeholder="Aylar" className="max-w-[200px]">
            {MONTHS.map((m) => (
              <MultiSelectItem key={m} value={m}>
                {m}
              </MultiSelectItem>
            ))}
          </MultiSelect>
          <label className="flex items-center gap-2 text-tremor-default text-tremor-content">
            <Switch defaultChecked /> Tekrarları gizle
          </label>
          <div className="ml-auto flex gap-2">
            <Button variant="light">Sıfırla</Button>
            <Button variant="secondary">Uygula</Button>
          </div>
        </Flex>
      </Card>

      <div className="grid grid-cols-[1fr_340px] gap-4">
        <Card>
          <Title>Birimler</Title>
          <Table className="mt-2">
            <TableHead>
              <TableRow>
                <TableHeaderCell>Birim</TableHeaderCell>
                <TableHeaderCell className="text-right">Duyuru</TableHeaderCell>
                <TableHeaderCell className="text-right">Pay</TableHeaderCell>
                <TableHeaderCell className="text-right">Değişim</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {departments.map((d, i) => (
                <TableRow key={d.label}>
                  <TableCell>{d.label}</TableCell>
                  <TableCell className="text-right">{d.value}</TableCell>
                  <TableCell className="text-right">%{Math.round((d.value / TOTAL) * 100)}</TableCell>
                  <TableCell className="text-right">
                    <BadgeDelta size="xs" deltaType={trends[i].startsWith('−') ? 'decrease' : 'increase'}>
                      {trends[i]}
                    </BadgeDelta>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        <Card>
          <Title>Kanal payı</Title>
          <CategoryBar className="mt-4" values={channelTotals.map((c) => Math.round((c.value / TOTAL) * 100))} colors={kuTremorBaseColors.slice(0, 3)} showLabels={false} />
          <Flex className="mt-2" justifyContent="start">
            <Text className="mr-4">E-posta</Text>
            <Text className="mr-4">İntranet</Text>
            <Text>Mobil</Text>
          </Flex>
          <Title className="mt-6">Düğmeler</Title>
          <Flex className="mt-3 flex-wrap gap-2" justifyContent="start">
            <Button>Birincil</Button>
            <Button variant="secondary">İkincil</Button>
            <Button variant="light">Açık</Button>
            <Button color="rose">Sil</Button>
            <Button size="xs">Küçük</Button>
            <Button disabled>Pasif</Button>
          </Flex>
          <Flex className="mt-4 gap-2" justifyContent="start">
            <Badge color="emerald">Yayında</Badge>
            <Badge color="amber">Taslak</Badge>
            <Badge color="gray">Arşiv</Badge>
          </Flex>
        </Card>
      </div>
    </main>
  );
}
