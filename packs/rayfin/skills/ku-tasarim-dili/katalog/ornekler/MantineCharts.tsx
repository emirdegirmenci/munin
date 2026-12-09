import '@mantine/core/styles.css';
import '@mantine/charts/styles.css';
import { AreaChart, BarChart, DonutChart } from '@mantine/charts';
import { Badge, Group, MantineProvider, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { kuMantineSeries as KS, kuMantineTheme } from '../../ku-tema/mantine';
import { KPI_LIST, SUBTITLE, TITLE, departments, monthly, topics, weekly } from './data';

const PIE = KS;

export default function MantineCharts() {
  return (
    <MantineProvider theme={kuMantineTheme}>
      <div style={{ background: 'var(--mantine-color-gray-0)', minHeight: '100vh', padding: '22px 32px' }}>
        <Group justify="space-between" align="flex-end" mb="md">
          <div>
            <Title order={2}>{TITLE}</Title>
            <Text c="dimmed" size="sm">
              {SUBTITLE}
            </Text>
          </div>
          <Badge variant="light" tt="none">@mantine/charts</Badge>
        </Group>
        <SimpleGrid cols={4} mb="md">
          {KPI_LIST.map((k) => (
            <Paper key={k.key} withBorder p="md" radius="md">
              <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                {k.label}
              </Text>
              <Text fw={700} fz={28}>
                {k.value}
              </Text>
              <Text size="xs" c="dimmed">
                {k.note}
              </Text>
            </Paper>
          ))}
        </SimpleGrid>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 16 }}>
          <Paper withBorder p="md" radius="md">
            <Text fw={600} mb="xs">
              Aylık duyuru · kanala göre
            </Text>
            <BarChart
              h={230}
              data={monthly}
              dataKey="ay"
              type="stacked"
              withLegend
              legendProps={{ verticalAlign: 'top', height: 30 }}
              series={[
                { name: 'eposta', label: 'E-posta', color: KS[0] },
                { name: 'intranet', label: 'İntranet', color: KS[1] },
                { name: 'mobil', label: 'Mobil uygulama', color: KS[2] },
              ]}
            />
          </Paper>
          <Paper withBorder p="md" radius="md">
            <Text fw={600} mb="xs">
              Konu dağılımı
            </Text>
            <Group wrap="nowrap" align="center">
              <DonutChart size={170} thickness={26} chartLabel="2.028" data={topics.map((t, i) => ({ name: t.label, value: t.value, color: PIE[i] }))} />
              <Stack gap={6}>
                {topics.map((t, i) => (
                  <Group key={t.label} gap={6} wrap="nowrap">
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: PIE[i] }} />
                    <Text size="sm">{t.label}</Text>
                  </Group>
                ))}
              </Stack>
            </Group>
          </Paper>
        </div>
        <SimpleGrid cols={2}>
          <Paper withBorder p="md" radius="md">
            <Text fw={600} mb="xs">
              Birimlere göre duyuru
            </Text>
            <BarChart
              h={230}
              data={departments}
              dataKey="label"
              orientation="vertical"
              yAxisProps={{ width: 130 }}
              gridAxis="none"
              series={[{ name: 'value', label: 'Duyuru', color: KS[0] }]}
            />
          </Paper>
          <Paper withBorder p="md" radius="md">
            <Text fw={600} mb="xs">
              Haftalık eğilim
            </Text>
            <AreaChart h={230} data={weekly} dataKey="hafta" curveType="monotone" series={[{ name: 'adet', label: 'Duyuru', color: KS[0] }]} />
          </Paper>
        </SimpleGrid>
      </div>
    </MantineProvider>
  );
}
