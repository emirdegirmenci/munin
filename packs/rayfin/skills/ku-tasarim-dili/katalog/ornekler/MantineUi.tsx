import '@mantine/core/styles.css';
import {
  Badge,
  Button,
  Group,
  MantineProvider,
  Paper,
  Progress,
  RingProgress,
  SegmentedControl,
  Select,
  SimpleGrid,
  Switch,
  Table,
  Tabs,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconDownload, IconPlus, IconSearch } from '@tabler/icons-react';
import { kuMantineTheme } from '../../ku-tema/mantine';
import { KU, KU_STATUS } from '../../ku-tema/palette';
import { KPI_LIST, MONTHS, SUBTITLE, TITLE, TOTAL, departments } from './data';

const trends = [12, 4, -3, 9, 1, -6];
const rings = [100, 62, 59, 12];

export default function MantineUi() {
  return (
    <MantineProvider theme={kuMantineTheme}>
      <div style={{ background: 'var(--mantine-color-gray-0)', minHeight: '100vh', padding: '24px 36px' }}>
        <Group justify="space-between" align="flex-end" mb="md">
          <div>
            <Title order={2}>{TITLE}</Title>
            <Text c="dimmed" size="sm">
              {SUBTITLE} · @mantine/core
            </Text>
          </div>
          <Group gap="xs">
            <Button variant="default" leftSection={<IconDownload size={16} />}>
              Dışa aktar
            </Button>
            <Button leftSection={<IconPlus size={16} />}>Yeni duyuru</Button>
          </Group>
        </Group>

        <Tabs defaultValue="genel" mb="md">
          <Tabs.List>
            <Tabs.Tab value="genel">Genel bakış</Tabs.Tab>
            <Tabs.Tab value="kanal">Kanallar</Tabs.Tab>
            <Tabs.Tab value="birim">Birimler</Tabs.Tab>
            <Tabs.Tab value="rapor">Raporlar</Tabs.Tab>
          </Tabs.List>
        </Tabs>

        <SimpleGrid cols={4} mb="md">
          {KPI_LIST.map((k, i) => (
            <Paper key={k.key} withBorder radius="md" p="md">
              <Group justify="space-between" wrap="nowrap">
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                    {k.label}
                  </Text>
                  <Text fw={700} fz={26}>
                    {k.value}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {k.note}
                  </Text>
                </div>
                <RingProgress size={64} thickness={7} roundCaps sections={[{ value: rings[i], color: 'kublue' }]} />
              </Group>
            </Paper>
          ))}
        </SimpleGrid>

        <Paper withBorder radius="md" p="sm" mb="md">
          <Group gap="sm">
            <TextInput placeholder="Duyuru ara…" leftSection={<IconSearch size={16} />} w={260} />
            <Select data={['Tüm kanallar', 'E-posta', 'İntranet', 'Mobil uygulama']} defaultValue="Tüm kanallar" w={180} />
            <Select data={['Nis–Ara', ...MONTHS]} defaultValue="Nis–Ara" w={140} />
            <SegmentedControl data={['Adet', 'İş günü başına']} />
            <Switch label="Tekrarları gizle" defaultChecked />
            <Group gap="xs" ml="auto">
              <Button variant="subtle">Sıfırla</Button>
              <Button variant="light">Uygula</Button>
            </Group>
          </Group>
        </Paper>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16 }}>
          <Paper withBorder radius="md" p="md">
            <Text fw={600} mb={4}>
              Birimler
            </Text>
            <Table striped highlightOnHover verticalSpacing={7}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Birim</Table.Th>
                  <Table.Th ta="right">Duyuru</Table.Th>
                  <Table.Th w={200}>Pay</Table.Th>
                  <Table.Th ta="right">Değişim</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {departments.map((d, i) => (
                  <Table.Tr key={d.label}>
                    <Table.Td fw={500}>{d.label}</Table.Td>
                    <Table.Td ta="right">{d.value}</Table.Td>
                    <Table.Td>
                      <Progress value={(d.value / TOTAL) * 100 * 3} size="sm" color="kublue" />
                    </Table.Td>
                    <Table.Td ta="right">
                      <Badge color={trends[i] < 0 ? KU_STATUS.critical : KU_STATUS.good} variant="light">
                        {trends[i] > 0 ? '+' : '−'}
                        {Math.abs(trends[i])}%
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>
          <Paper withBorder radius="md" p="md">
            <Text fw={600}>Düğmeler</Text>
            <Text size="sm" c="dimmed" mb="sm">
              Varyantlar
            </Text>
            <Group gap="xs">
              <Button>Dolu</Button>
              <Button variant="light">Açık</Button>
              <Button variant="outline">Çerçeveli</Button>
              <Button variant="subtle">Sade</Button>
              <Button variant="default">Varsayılan</Button>
              <Button color={KU.redDeep}>Sil</Button>
              <Button variant="gradient" gradient={{ from: 'ku', to: 'kublue', deg: 90 }}>
                Gradyan
              </Button>
              <Button size="xs">Küçük</Button>
              <Button disabled>Pasif</Button>
            </Group>
            <Group gap="xs" mt="md">
              <Badge>Yayında</Badge>
              <Badge variant="light">Taslak</Badge>
              <Badge variant="outline" color="gray">
                Arşiv
              </Badge>
            </Group>
          </Paper>
        </div>
      </div>
    </MantineProvider>
  );
}
