import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useMeta } from '../../context/MetaContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Card from '../../components/ui/Card.jsx';
import { Async } from '../../components/ui/State.jsx';

// One row per class + section. The class teacher can only see the students of the section assigned here.
export default function Assignments() {
  const { classes, activeYear } = useMeta();
  const toast = useToast();
  const teachers = useApi('/users', { role: 'CLASS_TEACHER' });
  const assign = useApi('/settings/assignments', { year: activeYear?._id }, { enabled: !!activeYear });
  const current = new Map((assign.data || []).map((a) => [`${a.schoolClass?._id}:${a.section}`, a.teacher?._id]));
  const rows = classes.flatMap((c) => c.sections.map((s) => ({ c, s })));

  const change = async (c, section, teacher) => {
    if (!teacher) return;
    try { await api('/settings/assignments', { method: 'PUT', body: { academicYear: activeYear._id, schoolClass: c._id, section, teacher } }); toast.success('Class teacher assigned'); assign.reload(); }
    catch (e) { toast.error(e.message); }
  };

  if (!activeYear) return <div className="alert">Create and activate an academic year first.</div>;
  return (
    <Card flush title={`Class teachers for ${activeYear.name}`}>
      <Async loading={teachers.loading || assign.loading} error={teachers.error || assign.error} reload={assign.reload}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Class</th><th>Section</th><th>Class teacher</th></tr></thead>
            <tbody>
              {rows.map(({ c, s }) => (
                <tr key={`${c._id}:${s}`}>
                  <td><strong>{c.name}</strong></td><td>{c.sections.length > 1 ? s : <span className="muted">Only section</span>}</td>
                  <td><select className="input" style={{ maxWidth: '18rem' }} value={current.get(`${c._id}:${s}`) || ''} onChange={(e) => change(c, s, e.target.value)}>
                    <option value="">Not assigned</option>{(teachers.data || []).filter((t) => t.isActive).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Async>
    </Card>
  );
}
