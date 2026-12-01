import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Card from '../../components/ui/Card.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Badge from '../../components/ui/Badge.jsx';
import { Async, Empty } from '../../components/ui/State.jsx';
import BarsChart from '../../components/charts/BarsChart.jsx';
import { money, fmtDateTime, label } from '../../utils/format.js';

export default function DeanDashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const { data: d, loading, error, reload } = useApi('/dashboard/dean');
  return (
    <>
      <PageHeader title={`Welcome in, ${user.name.split(' ')[0]}`} subtitle={d ? `Academic year ${d.year}` : ' '} />
      <Async loading={loading} error={error} reload={reload}>
        {d && (
          <div className="bento">
            <div className="span-3"><StatCard label="Active students" value={d.totalStudents} sub="This academic year" /></div>
            <div className="span-3"><StatCard tone="accent" label="Collected this month" value={money(d.fees.monthCollection)} sub={`Today: ${money(d.fees.todayCollection)}`} /></div>
            <div className="span-3"><StatCard tone="danger" label="Total pending dues" value={money(d.fees.totalPending)} sub={`${d.defaulters.totalDefaulters} students overdue`} /></div>
            <div className="span-3"><StatCard label="Collected this year" value={money(d.fees.totalCollected)} /></div>

            <div className="span-6">
              <Card title="Fee collection by month">
                <BarsChart data={d.fees.monthly} xKey="month" bars={[{ key: 'billed', name: 'Billed' }, { key: 'collected', name: 'Collected' }]} />
              </Card>
            </div>
            <div className="span-6">
              <Card title="Class-wise strength">
                <BarsChart data={d.classStrength} xKey="className" bars={[{ key: 'total', name: 'Students' }]} highlightMax />
              </Card>
            </div>

            <div className="span-4">
              <Card title="Top 5 students (overall)">
                {d.topPerformers.length === 0 ? <Empty text="No marks entered yet." /> : (
                  <div className="list">
                    {d.topPerformers.map((r, i) => (
                      <div className="list-row" key={r.enrollmentId}>
                        <div className={`rank ${i === 0 ? 'r1' : i === 1 ? 'r2' : ''}`}>{r.rank}</div>
                        <div className="grow"><div className="t">{r.name}</div><div className="s">{r.className}{r.section ? ` - ${r.section}` : ''}</div></div>
                        <strong>{r.percentage}%</strong>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
            <div className="span-4">
              <Card title="Fee defaulters" actions={<Link className="link-btn" to="/defaulters">View all</Link>}>
                {d.defaulters.rows.length === 0 ? <Empty text="No overdue fees." /> : (
                  <div className="list">
                    {d.defaulters.rows.map((r) => (
                      <div className="list-row" key={r.enrollmentId} style={{ cursor: 'pointer' }} onClick={() => nav(`/students/${r.studentId}`)}>
                        <Avatar name={r.name} size="sm" />
                        <div className="grow"><div className="t">{r.name}</div><div className="s">{r.className} - {r.monthsOverdue} month(s) overdue</div></div>
                        <strong style={{ color: 'var(--danger)' }}>{money(r.totalDue)}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
            <div className="span-4">
              <Card title="Recent extra-curricular">
                {d.recentActivities.length === 0 ? <Empty text="No activities yet." /> : (
                  <div className="list">
                    {d.recentActivities.map((a) => (
                      <div className="list-row" key={a._id}>
                        <div className="grow"><div className="t">{a.student?.fullName}</div><div className="s">{a.title} - {label(a.level)}</div></div>
                        <Badge tone="green">{a.result || label(a.category)}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            <div className="span-12">
              <Card title="Recent activity (audit log)" actions={<Link className="link-btn" to="/audit">Open audit log</Link>} flush>
                <div className="table-wrap" style={{ maxHeight: '18rem' }}>
                  <table>
                    <thead><tr><th>When</th><th>User</th><th>Action</th><th>Reason / details</th></tr></thead>
                    <tbody>
                      {d.recentAudit.length === 0 && <tr><td colSpan="4" className="muted">No changes recorded yet.</td></tr>}
                      {d.recentAudit.map((a) => (
                        <tr key={a._id}>
                          <td className="nowrap">{fmtDateTime(a.createdAt)}</td>
                          <td>{a.userName}</td>
                          <td><Badge>{label(a.action)}</Badge></td>
                          <td className="muted">{a.reason || a.meta?.student || ''}</td>
                        </tr>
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
