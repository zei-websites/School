import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useMyClasses } from '../hooks/useMyClasses.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Field from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';
import ClassSectionSelect from '../components/ui/ClassSectionSelect.jsx';
import { Async, Empty } from '../components/ui/State.jsx';

export default function MarksEntry() {
  const { activeYear } = useMeta();
  const toast = useToast();
  const { classes } = useMyClasses();
  const [sel, setSel] = useState({ classId: '', section: '', examId: '', subjectId: '' });
  const cls = classes.find((c) => c._id === sel.classId);
  const section = cls ? (cls.sections.length === 1 ? cls.sections[0] : sel.section) : '';

  const { data: exams } = useApi('/settings/exams', { year: activeYear?._id }, { enabled: !!activeYear });
  const { data: subjects } = useApi('/settings/subjects', { class: sel.classId }, { enabled: !!sel.classId });
  const ready = sel.classId && section && sel.examId && sel.subjectId;
  const { data: sheet, loading, error, reload } = useApi('/academics/marks', { exam: sel.examId, subject: sel.subjectId, class: sel.classId, section }, { enabled: !!ready });

  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (sheet) setValues(Object.fromEntries(sheet.rows.map((r) => [r.enrollmentId, r.marks ?? '']))); }, [sheet]);
  const max = sheet?.exam.maxMarks;

  const save = async () => {
    const entries = sheet.rows.map((r) => {
      const v = values[r.enrollmentId];
      return { enrollmentId: r.enrollmentId, marks: v === '' || v === undefined ? null : Number(v) };
    });
    const bad = entries.find((e) => e.marks !== null && (Number.isNaN(e.marks) || e.marks < 0 || e.marks > max));
    if (bad) return toast.error(`Marks must be between 0 and ${max}`);
    setBusy(true);
    try {
      const r = await api('/academics/marks', { method: 'POST', body: { examId: sel.examId, subjectId: sel.subjectId, classId: sel.classId, section, entries } });
      toast.success(r.message);
      reload();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Marks entry" subtitle="Choose class, exam and subject, then enter marks for every student." />
      <Card>
        <div className="filters" style={{ marginBottom: 0 }}>
          <ClassSectionSelect classes={classes} allSections={false} classId={sel.classId} section={sel.section} onChange={(v) => setSel({ ...sel, ...v, subjectId: '' })} requiredClass />
          <Field label="Exam" required><select value={sel.examId} onChange={(e) => setSel({ ...sel, examId: e.target.value })}><option value="">Select exam</option>{(exams || []).map((e) => <option key={e._id} value={e._id}>{e.name} (max {e.maxMarks})</option>)}</select></Field>
          <Field label="Subject" required><select value={sel.subjectId} onChange={(e) => setSel({ ...sel, subjectId: e.target.value })} disabled={!sel.classId}><option value="">Select subject</option>{(subjects || []).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select></Field>
        </div>
        {classes.length === 0 && <div className="alert mt">No class is assigned to you yet. Please ask the Dean.</div>}
      </Card>
      <div className="mt" />
      {ready && (
        <Card flush title={sheet ? `Marks out of ${max}` : 'Marks'} actions={<Button onClick={save} disabled={busy || !sheet}>{busy ? 'Saving...' : 'Save all marks'}</Button>}>
          <Async loading={loading} error={error} reload={reload}>
            {sheet && (sheet.rows.length === 0 ? <Empty text="No students in this class and section." /> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Roll</th><th>Student</th><th>Admission no.</th><th className="num">Marks (max {max})</th></tr></thead>
                  <tbody>
                    {sheet.rows.map((r) => (
                      <tr key={r.enrollmentId}>
                        <td>{r.rollNo}</td><td><strong>{r.name}</strong></td><td>{r.admissionNo}</td>
                        <td className="num"><input className="input" style={{ width: '7rem', textAlign: 'right' }} type="number" min="0" max={max} step="0.5" value={values[r.enrollmentId] ?? ''} onChange={(e) => setValues({ ...values, [r.enrollmentId]: e.target.value })} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </Async>
        </Card>
      )}
    </>
  );
}
