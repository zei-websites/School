import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell } from 'recharts';
import { AXIS_TICK, GRID, TOOLTIP, COLORS } from './ChartParts.jsx';

// bars = [{ key, name }]. Single series: the tallest bar is highlighted in green (like the reference design).
export default function BarsChart({ data, xKey, bars, small, highlightMax, stacked }) {
  const single = bars.length === 1;
  const max = single && highlightMax ? Math.max(...data.map((d) => d[bars[0].key] || 0)) : null;
  return (
    <div className={`chart-box ${small ? 'sm' : ''}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey={xKey} tick={AXIS_TICK} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip {...TOOLTIP} />
          {!single && <Legend wrapperStyle={{ fontSize: '0.8125rem', color: 'var(--muted)' }} />}
          {bars.map((b, i) => (
            <Bar key={b.key} dataKey={b.key} name={b.name} stackId={stacked ? 's' : undefined} radius={[6, 6, 0, 0]} fill={COLORS[i]} maxBarSize={44}>
              {single && highlightMax && data.map((d, idx) => <Cell key={idx} fill={d[b.key] === max ? 'var(--accent)' : 'var(--surface-3)'} />)}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
