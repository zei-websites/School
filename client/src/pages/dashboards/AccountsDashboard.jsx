import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Card from '../../components/ui/Card.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import { Async, Empty } from '../../components/ui/State.jsx';
import BarsChart from '../../components/charts/BarsChart.jsx';
import { money, fmtDateTime, label } from '../../utils/format.js';

export default function AccountsDashboard() {
  const nav = useNavigate();
  const { data: d, loading, error, reload } = useApi('/dashboard/accounts');
  return (
    <>
      <PageHeader title="Accounts overview" subtitle={d ? `Academic year ${d.year}` : ' '} />
      <Async loading={loading} error={error} reload={reload}>
        {d && (
          <div className="bento">
            <div className="span-4"><StatCard tone="accent" label="Collected today" value={money(d.fees.todayCollection)} /></div>
            <div className="span-4"><StatCard label="Collected this month" value={money(d.fees.monthCollection)} /></div>
            <div className="span-4"><StatCard tone="danger" label="Total pending" value={money(d.fees.totalPending)} sub={`${d.defaulters.totalDefaulters} students overdue`} /></div>
            <div className="span-8"><Card title="Billed vs collected"><BarsChart data={d.fees.monthly} xKey="month" bars={[{ key: 'billed', name: 'Billed' }, { key: 'collected', name: 'Collected' }]} /></Card></div>
            <div className="span-4">
              <Card title="Top defaulters" actions={<Link className="link-btn" to="/defaulters">View all</Link>}>
                {d.defaulters.rows.length === 0 ? <Empty text="No overdue fees." /> : (
                  <div className="list">
                    {d.defaulters.rows.slice(0, 6).map((r) => (
                      <div className="list-row" key={r.enrollmentId} style={{ cursor: 'pointer' }} onClick={() => nav(`/students/${r.studentId}`)}>
                        <Avatar name={r.name} size="sm" />
                        <div className="grow"><div className="t">{r.name}</div><div className="s">{r.className}</div></div>
                        <strong style={{ color: 'var(--danger)' }}>{money(r.totalDue)}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
            <div className="span-12">
              <Card title="Recent receipts" actions={<Link className="link-btn" to="/daybook">Open day book</Link>} flush>
                <div className="table-wrap" style={{ maxHeight: '18rem' }}>
                  <table>
                    <thead><tr><th>Receipt</th><th>Student</th><th>Date</th><th>Mode</th><th className="num">Amount</th><th>Status</th></tr></thead>
                    <tbody>
                      {d.recentPayments.map((p) => (
                        <tr key={p._id}><td>{p.receiptNo}</td><td>{p.student?.fullName}</td><td>{fmtDateTime(p.paymentDate)}</td><td>{label(p.mode)}</td><td className="num">{money(p.totalAmount)}</td><td><Badge status={p.status} /></td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          </div>
        )}
      </Async>
    </>
  );
}
