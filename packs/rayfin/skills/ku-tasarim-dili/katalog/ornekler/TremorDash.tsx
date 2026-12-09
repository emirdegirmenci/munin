import { AreaChart, BadgeDelta, BarChart, BarList, Card, DonutChart, Flex, Legend, Metric, Text, Title } from '@tremor/react';
import { CHANNELS, KPI_LIST, SUBTITLE, TITLE, departments, monthly, topics, weekly } from './data';
import '../styles/tremor.css';
import { kuTremorColors } from '../../ku-tema/tremor';

const chData = monthly.map((m) => ({ Ay: m.ay, 'E-posta': m.eposta, İntranet: m.intranet, 'Mobil uygulama': m.mobil }));
const deltas = ['+8,2%', '+1,4%', '−2,1%', '+0,6%'];
const fmt = (v: number) => v.toLocaleString('tr-TR');

export default function TremorDash() {
  return (
    <main className="min-h-screen bg-tremor-background-muted px-8 py-5">
      <Flex alignItems="end" className="mb-5">
        <div>
          <Title className="!text-2xl">{TITLE}</Title>
          <Text>{SUBTITLE}</Text>
        </div>
        <Text>@tremor/react</Text>
      </Flex>
      <div className="mb-4 grid grid-cols-4 gap-5">
        {KPI_LIST.map((k, i) => (
          <Card key={k.key} decoration="top" decorationColor="kured">
            <Flex alignItems="start">
              <Text>{k.label}</Text>
              <BadgeDelta deltaType={deltas[i].startsWith('−') ? 'moderateDecrease' : 'moderateIncrease'} size="xs">
                {deltas[i]}
              </BadgeDelta>
            </Flex>
            <Metric>{k.value}</Metric>
            <Text className="mt-1">{k.note}</Text>
          </Card>
        ))}
      </div>
      <div className="mb-4 grid grid-cols-3 gap-5">
        <Card className="col-span-2">
          <Title>Aylık duyuru · kanala göre</Title>
          <BarChart
            className="mt-2 h-48"
            data={chData}
            index="Ay"
            categories={CHANNELS.map((c) => c.label)}
            colors={kuTremorColors.slice(0, 3)}
            stack
            valueFormatter={fmt}
            yAxisWidth={40}
          />
        </Card>
        <Card>
          <Title>Konu dağılımı</Title>
          <DonutChart
            className="mt-4 h-40"
            data={topics}
            category="value"
            index="label"
            colors={kuTremorColors.slice(0, 5)}
            valueFormatter={fmt}
          />
          <Legend className="mt-4" categories={topics.map((t) => t.label)} colors={kuTremorColors.slice(0, 5)} />
        </Card>
      </div>
      <div className="grid grid-cols-2 gap-5">
        <Card>
          <Flex>
            <Title>Birimlere göre duyuru</Title>
            <Text>Adet</Text>
          </Flex>
          <BarList className="mt-3" color="kublue" data={departments.map((d) => ({ name: d.label, value: d.value }))} valueFormatter={fmt} />
        </Card>
        <Card>
          <Title>Haftalık eğilim</Title>
          <AreaChart className="mt-2 h-48" data={weekly} index="hafta" categories={['adet']} colors={['kublue']} valueFormatter={fmt} showLegend={false} yAxisWidth={36} />
        </Card>
      </div>
    </main>
  );
}
