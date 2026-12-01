import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useToast } from '../context/ToastContext.jsx';
import { ACTIVITY_CATEGORIES, LEVELS } from '../config/constants.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Field from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import ConfirmModal from '../components/ui/ConfirmModal.jsx';
import ActivityModal from '../components/ActivityModal.jsx';
import { Async, Empty } from '../components/ui/State.jsx';
import { fmtDate, label } from '../utils/format.js';

export default function Activities() {
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ category: '', level: '' });
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [del, setDel] = useState(null);
  useEffect(() => setPage(1), [f]);
  const { data, loading, error, reload } = useApi('/activities', { ...f, page, limit: 25 });
  const remove = async () => {
    try { await api(`/activities/${del._id}`, { method: 'DELETE' }); toast.success('Deleted'); setDel(null); reload(); } catch (e) { toast.error(e.message); }
  };
  return (
    <>
      <PageHeader title="Extra-curricular" subtitle="Sports, cultural activities, competitions and awards." actions={<Button icon={Plus} onClick={() => setAdding(true)}>Add entry</Button>} />
      <Card flush>
        <div className="filters" style={{ padding: '1.25rem 1.25rem 0' }}>
          <Field label="Category"><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">All</option>{ACTIVITY_CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select></Field>
          <Field label="Level"><select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}><option value="">All</option>{LEVELS.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select></Field>
        </div>
        <Async loading={loading} error={error} reload={reload}>
          {data && (data.items.length === 0 ? <Empty text="No entries found." /> : (
            <>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Student</th><th>Activity</th><th>Category</th><th>Level</th><th>Result</th><th>Date</th><th>Year</th><th></th></tr></thead>
                  <tbody>
                    {data.items.map((a) => (
                      <tr key={a._id}>
                        <td><button type="button" className="link-btn" onClick={() => nav(`/students/${a.student?._id}`)}>{a.student?.fullName}</button></td>
                        <td>{a.title}</td><td>{label(a.category)}</td><td>{label(a.level)}</td>
                        <td>{a.result ? <Badge tone="green">{a.result}</Badge> : '-'}</td><td>{fmtDate(a.activityDate)}</td><td>{a.academicYear?.name}</td>
                        <td><button type="button" className="link-btn" style={{ color: 'var(--danger)' }} onClick={() => setDel(a)}>Delete</button></td>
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
      {adding && <ActivityModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
      {del && <ConfirmModal danger title="Delete entry" message={`Delete "${del.title}" for ${del.student?.fullName}?`} confirmText="Delete" onConfirm={remove} onClose={() => setDel(null)} />}
    </>
  );
}
