import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { AXIS_TICK, GRID, TOOLTIP, COLORS } from './ChartParts.jsx';

export default function LinesChart({ data, xKey, lines, small, domain = [0, 100] }) {
  return (
    <div className={`chart-box ${small ? 'sm' : ''}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey={xKey} tick={AXIS_TICK} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} domain={domain} />
          <Tooltip {...TOOLTIP} />
          {lines.length > 1 && <Legend wrapperStyle={{ fontSize: '0.8125rem', color: 'var(--muted)' }} />}
          {lines.map((l, i) => (
            <Line key={l.key} type="monotone" dataKey={l.key} name={l.name} stroke={COLORS[i]} strokeWidth={3} dot={{ r: 4, fill: COLORS[i] }} connectNulls />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
