import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Field from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import ConfirmModal from '../components/ui/ConfirmModal.jsx';
import ClassSectionSelect from '../components/ui/ClassSectionSelect.jsx';
import { Async, Empty } from '../components/ui/State.jsx';
import { money } from '../utils/format.js';

export default function Promotion() {
  const { years, activeYear } = useMeta();
  const toast = useToast();
  const [fromYear, setFromYear] = useState('');
  const [toYear, setToYear] = useState('');
  const [sel, setSel] = useState({ classId: '', section: '' });
  const [lock, setLock] = useState(true);
  const [decisions, setDecisions] = useState({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState(null);

  useEffect(() => { if (activeYear && !fromYear) setFromYear(activeYear._id); }, [activeYear, fromYear]);
  const { data, loading, error, reload } = useApi('/promotion/preview', { fromYear, class: sel.classId, section: sel.section }, { enabled: !!fromYear && !!sel.classId });
  useEffect(() => { if (data) setDecisions(Object.fromEntries(data.rows.map((r) => [r.enrollmentId, { action: r.suggested, section: '' }]))); }, [data]);

  const setAll = (action) => setDecisions(Object.fromEntries(data.rows.map((r) => [r.enrollmentId, { ...decisions[r.enrollmentId], action }])));
  const run = async () => {
    setBusy(true);
    try {
      const body = { fromYear, toYear, lockFromYear: lock, decisions: data.rows.map((r) => ({ enrollmentId: r.enrollmentId, action: decisions[r.enrollmentId].action, section: decisions[r.enrollmentId].section || undefined })) };
      const s = await api('/promotion', { method: 'POST', body });
      setSummary(s);
      toast.success('Promotion completed');
      setConfirm(false);
      reload();
    } catch (e) { toast.error(e.message); setConfirm(false); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Yearly promotion" subtitle="Move students to the next class manually. Pending dues are carried forward to the new year." />
      <div className="alert" style={{ marginBottom: '1rem' }}>Before promoting: create the new academic year, add its fee structure for the next classes, and add its exams. Promote class by class.</div>
      <Card>
        <div className="filters" style={{ marginBottom: 0 }}>
          <Field label="From year"><select value={fromYear} onChange={(e) => setFromYear(e.target.value)}>{years.map((y) => <option key={y._id} value={y._id}>{y.name}</option>)}</select></Field>
          <Field label="To year"><select value={toYear} onChange={(e) => setToYear(e.target.value)}><option value="">Select new year</option>{years.filter((y) => y._id !== fromYear).map((y) => <option key={y._id} value={y._id}>{y.name}</option>)}</select></Field>
          <ClassSectionSelect classId={sel.classId} section={sel.section} onChange={setSel} requiredClass />
        </div>
      </Card>
      <div className="mt" />
      {sel.classId && (
        <Async loading={loading} error={error} reload={reload}>
          {data && (
            <Card flush title={`${data.currentClass}  →  ${data.nextClass}`}
              actions={<><Button variant="ghost" size="sm" onClick={() => setAll('PROMOTE')}>Promote all</Button><Button variant="ghost" size="sm" onClick={() => setAll('DETAIN')}>Detain all</Button></>}>
              {data.rows.length === 0 ? <Empty text="No students waiting for promotion in this class." /> : (
                <>
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Roll</th><th>Student</th><th className="num">Overall %</th><th>Result</th><th className="num">Pending dues</th><th>Decision</th>{data.nextClassSections.length > 1 && <th>New section</th>}</tr></thead>
                      <tbody>
                        {data.rows.map((r) => (
                          <tr key={r.enrollmentId}>
                            <td>{r.rollNo}</td><td><strong>{r.name}</strong><div className="muted small">{r.admissionNo}</div></td>
                            <td className="num">{r.percentage ?? '-'}</td>
                            <td>{r.passed === null ? <span className="muted">No marks</span> : <Badge tone={r.passed ? 'green' : 'red'}>{r.passed ? 'Pass' : 'Fail'}</Badge>}</td>
                            <td className="num">{money(r.pendingDues)}</td>
                            <td>
                              <select className="input" style={{ width: '9rem' }} value={decisions[r.enrollmentId]?.action || 'PROMOTE'} onChange={(e) => setDecisions({ ...decisions, [r.enrollmentId]: { ...decisions[r.enrollmentId], action: e.target.value } })}>
                                <option value="PROMOTE">Promote</option><option value="DETAIN">Detain</option><option value="LEFT">Left school</option>
                              </select>
                            </td>
                            {data.nextClassSections.length > 1 && (
                              <td><select className="input" style={{ width: '7rem' }} value={decisions[r.enrollmentId]?.section || ''} onChange={(e) => setDecisions({ ...decisions, [r.enrollmentId]: { ...decisions[r.enrollmentId], section: e.target.value } })}>
                                <option value="">Same / first</option>{data.nextClassSections.map((s) => <option key={s}>{s}</option>)}
                              </select></td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="row-between" style={{ padding: '1rem 1.25rem' }}>
                    <label className="check"><input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} /> Lock the old year after promotion (read only)</label>
                    <Button onClick={() => setConfirm(true)} disabled={!toYear}>Promote {data.rows.length} student(s)</Button>
                  </div>
                  {!toYear && <p className="muted small" style={{ padding: '0 1.25rem 1rem' }}>Select the new academic year first.</p>}
                </>
              )}
            </Card>
          )}
        </Async>
      )}
      {summary && (
        <Card title="Promotion result" className="mt">
          <div className="row">
            <Badge tone="green">Promoted: {summary.promoted}</Badge><Badge tone="yellow">Detained: {summary.detained}</Badge><Badge tone="red">Left: {summary.left}</Badge><Badge tone="blue">Passed out: {summary.passedOut}</Badge>
          </div>
          {summary.errors.length > 0 && <div className="alert error mt">{summary.errors.map((e, i) => <div key={i}>{e.student || e.enrollmentId}: {e.error}</div>)}</div>}
        </Card>
      )}
      {confirm && <ConfirmModal title="Confirm promotion" message="This cannot be undone easily. New enrollments and fee months will be created for the selected year. Continue?" confirmText="Yes, promote" busy={busy} onConfirm={run} onClose={() => setConfirm(false)} />}
    </>
  );
}
