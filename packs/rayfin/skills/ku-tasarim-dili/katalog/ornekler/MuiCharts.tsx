import type { ReactNode } from 'react';
import { Box, Card, CardContent, Chip, CssBaseline, Stack, ThemeProvider, Typography, createTheme } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { LineChart } from '@mui/x-charts/LineChart';
import { PieChart } from '@mui/x-charts/PieChart';
import { CHANNELS, KPI_LIST, SUBTITLE, TITLE, departments, monthly, topics, weekly } from './data';
import { SHOT } from './mode';
import { kuMuiChartColors, kuMuiThemeOptions } from '../../ku-tema/mui';

const theme = createTheme(kuMuiThemeOptions);

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card variant="outlined">
      <CardContent sx={{ pb: '8px !important' }}>
        <Typography variant="subtitle1" fontWeight={600}>
          {title}
        </Typography>
        {children}
      </CardContent>
    </Card>
  );
}

export default function MuiCharts() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', px: 4, py: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={2}>
          <Box>
            <Typography variant="h5" fontWeight={500}>
              {TITLE}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {SUBTITLE}
            </Typography>
          </Box>
          <Chip label="@mui/x-charts (MIT)" size="small" variant="outlined" />
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2, mb: 2 }}>
          {KPI_LIST.map((k) => (
            <Card key={k.key} elevation={1}>
              <CardContent>
                <Typography variant="body2" color="text.secondary">
                  {k.label}
                </Typography>
                <Typography variant="h4">{k.value}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {k.note}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 2, mb: 2 }}>
          <Panel title="Aylık duyuru · kanala göre">
            <BarChart
              height={250}
              dataset={monthly}
              xAxis={[{ scaleType: 'band', dataKey: 'ay' }]}
              series={CHANNELS.map((c) => ({ dataKey: c.key, label: c.label, stack: 'k' }))}
              skipAnimation={SHOT}
              colors={kuMuiChartColors}
              margin={{ left: 0, right: 10, top: 10, bottom: 0 }}
            />
          </Panel>
          <Panel title="Konu dağılımı">
            <PieChart
              height={250}
              series={[{ data: topics.map((t, i) => ({ id: i, value: t.value, label: t.label })), innerRadius: 50, outerRadius: 90, paddingAngle: 2, cornerRadius: 4 }]}
              skipAnimation={SHOT}
              colors={kuMuiChartColors}
            />
          </Panel>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <Panel title="Birimlere göre duyuru">
            <BarChart
              height={250}
              layout="horizontal"
              dataset={departments}
              yAxis={[{ scaleType: 'band', dataKey: 'label', width: 130 }]}
              series={[{ dataKey: 'value', label: 'Duyuru' }]}
              hideLegend
              skipAnimation={SHOT}
              colors={kuMuiChartColors}
              margin={{ left: 0, right: 24, top: 10, bottom: 0 }}
            />
          </Panel>
          <Panel title="Haftalık eğilim">
            <LineChart
              height={250}
              dataset={weekly}
              xAxis={[{ scaleType: 'point', dataKey: 'hafta' }]}
              series={[{ dataKey: 'adet', label: 'Duyuru', area: true, showMark: false }]}
              hideLegend
              skipAnimation={SHOT}
              colors={kuMuiChartColors}
              margin={{ left: 0, right: 10, top: 10, bottom: 0 }}
            />
          </Panel>
        </Box>
      </Box>
    </ThemeProvider>
  );
}
