export default function StatCard({ label, value, sub, tone }) {
  return (
    <div className={`card stat ${tone || ''}`}>
      <span className="label">{label}</span>
      <span className="value">{value}</span>
      {sub && <span className="sub">{sub}</span>}
    </div>
  );
}
