import { useApi } from '../../hooks/useApi.js';
import Card from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import { Async, Empty } from '../../components/ui/State.jsx';
import { fmtDate } from '../../utils/format.js';

export default function AttendanceCard({ enrollmentId }) {
  const { data: d, loading, error, reload } = useApi(`/attendance/student/${enrollmentId}`);
  return (
    <Card flush title={d?.percentage != null ? `Attendance: ${d.percentage}%` : 'Attendance'}>
      <Async loading={loading} error={error} reload={reload}>
        {d && (d.records.length === 0 ? <Empty text="No attendance marked yet." /> : (
          <>
            <p className="muted small" style={{ padding: '0 1.25rem 0.75rem' }}>
              Present: {d.summary.PRESENT}, Absent: {d.summary.ABSENT}, Late: {d.summary.LATE}, Leave: {d.summary.LEAVE}
            </p>
            <div className="table-wrap" style={{ maxHeight: '18rem' }}>
              <table>
                <thead><tr><th>Date</th><th>Status</th><th>Marked by</th></tr></thead>
                <tbody>
                  {d.records.map((r) => (
                    <tr key={r._id}><td>{fmtDate(r.date)}</td><td><Badge status={r.status} /></td><td>{r.markedByName}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ))}
      </Async>
    </Card>
  );
}
