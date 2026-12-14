import { ResponsiveBar } from '@nivo/bar';
import { ResponsiveHeatMap } from '@nivo/heatmap';
import { ResponsiveLine } from '@nivo/line';
import { ResponsivePie } from '@nivo/pie';
import { CHANNELS, HOURS, WEEKDAYS, departments, heat, monthly, topics, weekly } from './data';
import { ANIM } from './mode';
import { kuNivoColors, kuNivoSequential, kuNivoTheme } from '../../ku-tema/nivo';
import { KU } from '../../ku-tema/palette';
import { Shell } from './Shell';

const theme = kuNivoTheme;
const barData = monthly.map((m) => ({ ay: m.ay, 'E-posta': m.eposta, İntranet: m.intranet, 'Mobil uygulama': m.mobil }));

export default function NivoDash() {
  return (
    <Shell
      theme="t-nivo"
      lib="@nivo/*"
      monthly={
        <ResponsiveBar
          data={barData}
          keys={CHANNELS.map((c) => c.label)}
          indexBy="ay"
          margin={{ top: 8, right: 130, bottom: 26, left: 40 }}
          padding={0.3}
          colors={kuNivoColors}
          borderRadius={2}
          enableLabel={false}
          axisBottom={{ tickSize: 0, tickPadding: 8 }}
          axisLeft={{ tickSize: 0, tickPadding: 6 }}
          legends={[{ dataFrom: 'keys', anchor: 'right', direction: 'column', translateX: 120, itemWidth: 110, itemHeight: 20, symbolSize: 12 }]}
          theme={theme}
          animate={ANIM}
        />
      }
      donut={
        <ResponsivePie
          data={topics.map((t) => ({ id: t.label, label: t.label, value: t.value }))}
          margin={{ top: 16, right: 70, bottom: 16, left: 70 }}
          innerRadius={0.58}
          padAngle={1.2}
          cornerRadius={4}
          activeOuterRadiusOffset={6}
          colors={kuNivoColors}
          arcLinkLabelsThickness={1.5}
          arcLinkLabelsDiagonalLength={8}
          arcLinkLabelsStraightLength={8}
          arcLinkLabelsTextColor={KU.ink}
          arcLabelsSkipAngle={20}
          theme={theme}
          animate={ANIM}
        />
      }
      dept={
        <ResponsiveBar
          data={[...departments].reverse()}
          keys={['value']}
          indexBy="label"
          layout="horizontal"
          margin={{ top: 4, right: 16, bottom: 10, left: 128 }}
          padding={0.35}
          colors={[kuNivoColors[0]]}
          borderRadius={3}
          labelTextColor="#ffffff"
          axisBottom={null}
          axisLeft={{ tickSize: 0, tickPadding: 8 }}
          enableGridY={false}
          theme={theme}
          animate={ANIM}
        />
      }
      trend={
        <ResponsiveLine
          data={[{ id: 'Duyuru', data: weekly.map((w) => ({ x: w.hafta, y: w.adet })) }]}
          margin={{ top: 10, right: 14, bottom: 28, left: 36 }}
          curve="monotoneX"
          enableArea
          areaOpacity={0.15}
          enablePoints={false}
          colors={[kuNivoColors[0]]}
          axisBottom={{ tickSize: 0, tickPadding: 8, tickValues: weekly.filter((_, i) => i % 8 === 0).map((w) => w.hafta) }}
          axisLeft={{ tickSize: 0, tickPadding: 6, tickValues: 5 }}
          enableGridX={false}
          useMesh
          theme={theme}
          animate={ANIM}
        />
      }
      extra={
        <ResponsiveHeatMap
          data={WEEKDAYS.map((d, r) => ({ id: d, data: HOURS.map((h, c) => ({ x: String(h), y: heat[r][c] })) }))}
          margin={{ top: 22, right: 6, bottom: 6, left: 34 }}
          axisTop={{ tickSize: 0, tickPadding: 4 }}
          axisLeft={{ tickSize: 0, tickPadding: 6 }}
          colors={kuNivoSequential}
          borderRadius={3}
          xInnerPadding={0.06}
          yInnerPadding={0.08}
          enableLabels={false}
          theme={theme}
          animate={ANIM}
        />
      }
    />
  );
}
