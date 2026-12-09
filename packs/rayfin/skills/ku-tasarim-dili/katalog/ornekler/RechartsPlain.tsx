import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHANNELS, departments, monthly, topics, weekly } from './data';
import { ANIM } from './mode';
import { kuRechartsColors } from '../../ku-tema/recharts';
import { KU } from '../../ku-tema/palette';
import { Shell } from './Shell';

// Recharts varsayılan düzeni (kesikli ızgara, alt lejant); renkler KU sırası (ku-tema/recharts.ts).
const C = kuRechartsColors;
const PIE = kuRechartsColors;
// Recharts lejant metnini seri rengiyle boyar; turkuaz/amber açık zeminde okunmuyor, metni mürekkep rengine çekiyoruz.
const inkLegend = (v: string) => <span style={{ color: KU.ink }}>{v}</span>;

export default function RechartsPlain() {
  return (
    <Shell
      theme="t-recharts"
      lib="recharts"
      monthly={
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={monthly}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="ay" />
            <YAxis />
            <Tooltip />
            <Legend formatter={inkLegend} />
            {CHANNELS.map((c, i) => (
              <Bar key={c.key} dataKey={c.key} name={c.label} fill={C[i]} isAnimationActive={ANIM} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      }
      donut={
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={topics} dataKey="value" nameKey="label" innerRadius={50} outerRadius={80} isAnimationActive={ANIM}>
              {topics.map((t, i) => (
                <Cell key={t.label} fill={PIE[i]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend formatter={inkLegend} />
          </PieChart>
        </ResponsiveContainer>
      }
      dept={
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={departments} layout="vertical" margin={{ left: 0, right: 10 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis type="category" dataKey="label" width={135} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="value" name="Duyuru" fill={C[0]} isAnimationActive={ANIM} />
          </BarChart>
        </ResponsiveContainer>
      }
      trend={
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={weekly}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="hafta" interval={5} />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="adet" name="Duyuru" stroke={C[0]} isAnimationActive={ANIM} />
          </LineChart>
        </ResponsiveContainer>
      }
    />
  );
}
