import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useMyClasses } from '../hooks/useMyClasses.js';
import { ATTENDANCE_STATUS } from '../config/constants.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Field from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';
import ClassSectionSelect from '../components/ui/ClassSectionSelect.jsx';
import { Async, Empty } from '../components/ui/State.jsx';
import { label } from '../utils/format.js';

export default function Attendance() {
  const { activeYear } = useMeta();
  const toast = useToast();
  const { classes } = useMyClasses();
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [sel, setSel] = useState({ classId: '', section: '' });
  const [date, setDate] = useState(today);
  const cls = classes.find((c) => c._id === sel.classId);
  const section = cls ? (cls.sections.length === 1 ? cls.sections[0] : sel.section) : '';
  const ready = !!(activeYear && sel.classId && section && date);

  const { data: sheet, loading, error, reload } = useApi('/attendance', { class: sel.classId, section, date }, { enabled: ready });
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (sheet) setValues(Object.fromEntries(sheet.rows.map((r) => [r.enrollmentId, r.status || '']))); }, [sheet]);

  const rows = sheet?.rows || [];
  const marked = rows.filter((r) => values[r.enrollmentId]).length;
  const count = (s) => rows.filter((r) => values[r.enrollmentId] === s).length;
  const markAll = () => setValues(Object.fromEntries(rows.map((r) => [r.enrollmentId, values[r.enrollmentId] || 'PRESENT'])));

  const save = async () => {
    const entries = rows.filter((r) => values[r.enrollmentId]).map((r) => ({ enrollmentId: r.enrollmentId, status: values[r.enrollmentId] }));
    if (!entries.length) return toast.error('Mark at least one student');
    setBusy(true);
    try {
      const res = await api('/attendance', { method: 'POST', body: { classId: sel.classId, section, date, entries } });
      toast.success(res.message);
      reload();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Attendance" subtitle="Choose class and date, mark each student, then save. You can update a saved day later." />
      <Card>
        <div className="filters" style={{ marginBottom: 0 }}>
          <ClassSectionSelect classes={classes} allSections={false} classId={sel.classId} section={sel.section} onChange={setSel} requiredClass />
          <Field label="Date" required><input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} /></Field>
        </div>
        {classes.length === 0 && <div className="alert mt">No class is assigned to you yet. Please ask the Dean.</div>}
      </Card>
      <div className="mt" />
      {ready && (
        <Card flush title={`${marked} of ${rows.length} marked`}
          actions={<>
            <Button variant="ghost" size="sm" onClick={markAll} disabled={loading || !rows.length || sheet?.isLocked}>Mark remaining present</Button>
            <Button onClick={save} disabled={busy || loading || !marked || sheet?.isLocked}>{busy ? 'Saving...' : 'Save attendance'}</Button>
          </>}>
          <Async loading={loading} error={error} reload={reload}>
            {sheet && (rows.length === 0 ? <Empty text="No students in this class and section." /> : (
              <>
                <p className="muted small" style={{ padding: '0 1.25rem 0.75rem' }}>
                  {ATTENDANCE_STATUS.map((s) => `${label(s)}: ${count(s)}`).join(', ')}
                </p>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Roll</th><th>Student</th><th>Admission no.</th><th>Attendance</th></tr></thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.enrollmentId}>
                          <td>{r.rollNo}</td>
                          <td><strong>{r.name}</strong></td>
                          <td>{r.admissionNo}</td>
                          <td>
                            <select className="input" style={{ width: '9rem' }} aria-label={`Attendance for ${r.name}`} disabled={sheet.isLocked}
                              value={values[r.enrollmentId] || ''} onChange={(e) => setValues({ ...values, [r.enrollmentId]: e.target.value })}>
                              <option value="" disabled>Not marked</option>
                              {ATTENDANCE_STATUS.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ))}
          </Async>
        </Card>
      )}
    </>
  );
}
