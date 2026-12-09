import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Filler, Legend, LineElement, LinearScale, PointElement, Tooltip } from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { CHANNELS, departments, monthly, topics, weekly } from './data';
import { ANIM } from './mode';
import { Shell } from './Shell';
import { applyKuDefaults, kuAlpha, kuChartjsColors } from '../../ku-tema/chartjs';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, LineElement, PointElement, Filler, Tooltip, Legend);
applyKuDefaults(ChartJS);

// Chart.js varsayılan düzeni; renkler KU sırası (ku-tema/chartjs.ts).
const COL = [...kuChartjsColors];
const base = { responsive: true, maintainAspectRatio: false, animation: ANIM ? undefined : (false as const) };

export default function ChartjsDash() {
  return (
    <Shell
      theme="t-chartjs"
      lib="chart.js + react-chartjs-2"
      monthly={
        <Bar
          options={{ ...base, plugins: { legend: { position: 'top' } }, scales: { x: { stacked: true }, y: { stacked: true } } }}
          data={{
            labels: monthly.map((m) => m.ay),
            datasets: CHANNELS.map((c, i) => ({ label: c.label, data: monthly.map((m) => m[c.key]), backgroundColor: COL[i] })),
          }}
        />
      }
      donut={
        <Doughnut
          options={{ ...base, plugins: { legend: { position: 'right' } } }}
          data={{ labels: topics.map((t) => t.label), datasets: [{ data: topics.map((t) => t.value), backgroundColor: COL.slice(0, 5) }] }}
        />
      }
      dept={
        <Bar
          options={{ ...base, indexAxis: 'y', plugins: { legend: { display: false } } }}
          data={{ labels: departments.map((d) => d.label), datasets: [{ label: 'Duyuru', data: departments.map((d) => d.value), backgroundColor: kuAlpha(COL[0], 0.85), borderColor: COL[0], borderWidth: 1 }] }}
        />
      }
      trend={
        <Line
          options={{ ...base, plugins: { legend: { display: false } } }}
          data={{
            labels: weekly.map((w) => w.hafta),
            datasets: [{ label: 'Duyuru', data: weekly.map((w) => w.adet), borderColor: COL[0], backgroundColor: kuAlpha(COL[0], 0.12), fill: true, tension: 0.35, pointRadius: 2 }],
          }}
        />
      }
    />
  );
}
