import { useEffect, useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Field from '../components/ui/Field.jsx';
import Badge from '../components/ui/Badge.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { Async, Empty } from '../components/ui/State.jsx';
import { fmtDateTime, label } from '../utils/format.js';

const short = (v) => (v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));

export default function AuditLog() {
  const [f, setF] = useState({ entity: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [f]);
  const { data, loading, error, reload } = useApi('/audit', { ...f, page, limit: 30 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <PageHeader title="Audit log" subtitle="Who changed what and when. Covers fees, marks and promotion." />
      <Card flush>
        <div className="filters" style={{ padding: '1.25rem 1.25rem 0' }}>
          <Field label="Area"><select value={f.entity} onChange={set('entity')}><option value="">All</option><option value="FEES">Fees</option><option value="MARKS">Marks</option><option value="ATTENDANCE">Attendance</option><option value="PROMOTION">Promotion</option></select></Field>
          <Field label="From"><input type="date" value={f.from} onChange={set('from')} /></Field>
          <Field label="To"><input type="date" value={f.to} onChange={set('to')} /></Field>
        </div>
        <Async loading={loading} error={error} reload={reload}>
          {data && (data.items.length === 0 ? <Empty text="No records for this filter." /> : (
            <>
              <div className="table-wrap" style={{ maxHeight: '40rem' }}>
                <table>
                  <thead><tr><th>When</th><th>User</th><th>Action</th><th>Before</th><th>After</th><th>Reason / details</th></tr></thead>
                  <tbody>
                    {data.items.map((a) => (
                      <tr key={a._id}>
                        <td className="nowrap">{fmtDateTime(a.createdAt)}</td>
                        <td>{a.userName}<div className="muted small">{label(a.role)}</div></td>
                        <td><Badge>{label(a.action)}</Badge></td>
                        <td><code className="muted">{short(a.before)}</code></td>
                        <td><code>{short(a.after)}</code></td>
                        <td className="small">{a.reason}{a.meta && <div className="muted">{[a.meta.student, a.meta.subject, a.meta.exam, a.meta.date].filter(Boolean).join(' · ')}</div>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={data.page} pages={data.pages} onChange={setPage} />
            </>
          ))}
        </Async>
      </Card>
    </>
  );
}
