import * as echarts from 'echarts';
import ReactECharts from 'echarts-for-react';
import { registerKuTheme } from '../../ku-tema/echarts';
import { KU_SEQ } from '../../ku-tema/palette';
import { CHANNELS, HOURS, WEEKDAYS, departments, heat, heatMax, monthly, topics, weekly } from './data';
import { ANIM } from './mode';
import { Shell } from './Shell';

const KU_THEME = registerKuTheme(echarts);
const S = { style: { height: '100%', width: '100%' }, theme: KU_THEME };
const grid = { left: 40, right: 16, top: 34, bottom: 26 };

export default function EchartsDash() {
  return (
    <Shell
      theme="t-echarts"
      lib="echarts + echarts-for-react"
      monthly={
        <ReactECharts
          {...S}
          option={{
            animation: ANIM,
            tooltip: { trigger: 'axis' },
            legend: { top: 0 },
            grid,
            xAxis: { type: 'category', data: monthly.map((m) => m.ay) },
            yAxis: { type: 'value' },
            series: CHANNELS.map((c) => ({ name: c.label, type: 'bar', stack: 'k', data: monthly.map((m) => m[c.key]), emphasis: { focus: 'series' } })),
          }}
        />
      }
      donut={
        <ReactECharts
          {...S}
          option={{
            animation: ANIM,
            tooltip: { trigger: 'item' },
            legend: { bottom: 0, itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 11 } },
            series: [
              {
                type: 'pie',
                radius: ['42%', '68%'],
                center: ['50%', '42%'],
                itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
                label: { show: false },
                data: topics.map((t) => ({ name: t.label, value: t.value })),
              },
            ],
          }}
        />
      }
      dept={
        <ReactECharts
          {...S}
          option={{
            animation: ANIM,
            tooltip: { trigger: 'axis' },
            grid: { left: 120, right: 30, top: 6, bottom: 20 },
            xAxis: { type: 'value' },
            yAxis: { type: 'category', inverse: true, data: departments.map((d) => d.label) },
            series: [{ type: 'bar', data: departments.map((d) => d.value), label: { show: true, position: 'right' } }],
          }}
        />
      }
      trend={
        <ReactECharts
          {...S}
          option={{
            animation: ANIM,
            tooltip: { trigger: 'axis' },
            grid: { left: 36, right: 12, top: 14, bottom: 26 },
            xAxis: { type: 'category', boundaryGap: false, data: weekly.map((w) => w.hafta) },
            yAxis: { type: 'value' },
            series: [{ type: 'line', smooth: true, symbol: 'none', areaStyle: {}, data: weekly.map((w) => w.adet), name: 'Duyuru' }],
          }}
        />
      }
      extra={
        <ReactECharts
          {...S}
          option={{
            animation: ANIM,
            tooltip: { position: 'top' },
            grid: { left: 36, right: 8, top: 6, bottom: 58 },
            xAxis: { type: 'category', data: HOURS.map((h) => `${h}`), splitLine: { show: false } },
            yAxis: { type: 'category', data: [...WEEKDAYS], inverse: true, splitLine: { show: false } },
            visualMap: { min: 0, max: heatMax, calculable: false, inRange: { color: [...KU_SEQ] }, orient: 'horizontal', left: 'center', bottom: 0, itemHeight: 120, itemWidth: 10, textStyle: { fontSize: 10 } },
            series: [{ type: 'heatmap', name: 'Duyuru', itemStyle: { borderColor: '#fff', borderWidth: 2 }, data: heat.flatMap((row, r) => row.map((v, c) => [c, r, v])) }],
          }}
        />
      }
    />
  );
}
