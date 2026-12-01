import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { TOOLTIP, COLORS } from './ChartParts.jsx';
import { label } from '../../utils/format.js';

export default function DonutChart({ data, small }) {
  const rows = data.map((d) => ({ ...d, name: label(d.name) }));
  return (
    <div className={`chart-box ${small ? 'sm' : ''}`}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={rows} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={3} stroke="none">
            {rows.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Pie>
          <Tooltip {...TOOLTIP} />
          <Legend wrapperStyle={{ fontSize: '0.8125rem', color: 'var(--muted)' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
