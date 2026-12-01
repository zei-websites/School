import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ROLES } from '../../config/constants.js';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import ConfirmModal from '../../components/ui/ConfirmModal.jsx';
import { Empty } from '../../components/ui/State.jsx';
import DonutChart from '../../components/charts/DonutChart.jsx';
import BarsChart from '../../components/charts/BarsChart.jsx';
import ActivityModal from '../../components/ActivityModal.jsx';
import { fmtDate, label } from '../../utils/format.js';

export default function ExtraTab({ data, reload }) {
  const { user } = useAuth();
  const toast = useToast();
  const x = data.extra;
  const canEdit = (user.role === ROLES.PT_TEACHER || user.role === ROLES.DEAN) && !data.basic.year.isLocked;
  const [adding, setAdding] = useState(false);
  const [del, setDel] = useState(null);
  const student = { studentId: data.basic._id, name: data.basic.fullName, admissionNo: data.basic.admissionNo };

  const remove = async () => {
    try { await api(`/activities/${del._id}`, { method: 'DELETE' }); toast.success('Activity deleted'); setDel(null); reload(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <div className="stack">
      <div className="grid cols-3">
        <StatCard label="Total activities" value={x.items.length} />
        <StatCard tone="accent" label="Wins / top positions" value={x.wins} />
        <StatCard label="Highest level" value={x.byLevel.length ? label(['INTERNATIONAL', 'NATIONAL', 'STATE', 'DISTRICT', 'INTER_SCHOOL', 'SCHOOL'].find((l) => x.byLevel.some((b) => b.name === l))) : '-'} />
      </div>
      <div className="grid cols-3">
        <Card title="By category">{x.items.length ? <DonutChart small data={x.byCategory} /> : <Empty text="No activities yet." />}</Card>
        <Card title="By level">{x.items.length ? <BarsChart small data={x.byLevel.map((b) => ({ ...b, name: label(b.name) }))} xKey="name" bars={[{ key: 'value', name: 'Activities' }]} highlightMax /> : <Empty text="No activities yet." />}</Card>
        <Card title="Year-wise timeline">{x.items.length ? <BarsChart small data={x.timeline} xKey="name" bars={[{ key: 'value', name: 'Activities' }]} highlightMax /> : <Empty text="No activities yet." />}</Card>
      </div>
      <Card flush title="Activities and awards" actions={canEdit && <Button size="sm" icon={Plus} onClick={() => setAdding(true)}>Add entry</Button>}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Activity</th><th>Category</th><th>Level</th><th>Result</th><th>Date</th><th>Year</th><th></th></tr></thead>
            <tbody>
              {x.items.length === 0 && <tr><td colSpan="7" className="muted">Nothing recorded yet.</td></tr>}
              {x.items.map((a) => (
                <tr key={a._id}>
                  <td><strong>{a.title}</strong>{a.venue && <div className="muted small">{a.venue}</div>}</td>
                  <td>{label(a.category)}</td><td>{label(a.level)}</td>
                  <td>{a.result ? <Badge tone="green">{a.result}</Badge> : '-'}</td>
                  <td>{fmtDate(a.activityDate)}</td><td>{a.academicYear?.name}</td>
                  <td>{canEdit && <button type="button" className="link-btn" style={{ color: 'var(--danger)' }} onClick={() => setDel(a)}>Delete</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {adding && <ActivityModal student={student} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
      {del && <ConfirmModal danger title="Delete activity" message={`Delete "${del.title}"?`} confirmText="Delete" onConfirm={remove} onClose={() => setDel(null)} />}
    </div>
  );
}
