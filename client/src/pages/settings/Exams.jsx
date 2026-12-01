import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useMeta } from '../../context/MetaContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { EXAM_TYPES } from '../../config/constants.js';
import Card from '../../components/ui/Card.jsx';
import Field from '../../components/ui/Field.jsx';
import Button from '../../components/ui/Button.jsx';
import { Async } from '../../components/ui/State.jsx';
import { label } from '../../utils/format.js';

export default function Exams() {
  const { years, activeYear } = useMeta();
  const toast = useToast();
  const [year, setYear] = useState('');
  useEffect(() => { if (activeYear && !year) setYear(activeYear._id); }, [activeYear, year]);
  const { data, loading, error, reload } = useApi('/settings/exams', { year }, { enabled: !!year });
  const [f, setF] = useState({ name: '', type: 'UNIT_TEST', maxMarks: 25, order: 1 });
  const run = async (fn, ok) => { try { await fn(); toast.success(ok); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="stack">
      <Card title="Add exam">
        <div className="filters" style={{ marginBottom: 0 }}>
          <Field label="Name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Unit Test 1" /></Field>
          <Field label="Type"><select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{EXAM_TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}</select></Field>
          <Field label="Max marks per subject"><input type="number" min="1" value={f.maxMarks} onChange={(e) => setF({ ...f, maxMarks: e.target.value })} /></Field>
          <Field label="Order in year"><input type="number" min="1" value={f.order} onChange={(e) => setF({ ...f, order: e.target.value })} /></Field>
          <Button disabled={!f.name.trim() || !year} onClick={() => run(() => api('/settings/exams', { method: 'POST', body: { ...f, name: f.name.trim(), maxMarks: Number(f.maxMarks), order: Number(f.order), academicYear: year } }), 'Exam added')}>Add exam</Button>
        </div>
      </Card>
      <Card flush title="Exams" actions={<select className="input" style={{ width: '10rem' }} value={year} onChange={(e) => setYear(e.target.value)}>{years.map((y) => <option key={y._id} value={y._id}>{y.name}</option>)}</select>}>
        <Async loading={loading} error={error} reload={reload}>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order</th><th>Exam</th><th>Type</th><th className="num">Max marks</th><th></th></tr></thead>
              <tbody>
                {(data || []).length === 0 && <tr><td colSpan="5" className="muted">No exams for this year.</td></tr>}
                {(data || []).map((e) => (
                  <tr key={e._id}><td>{e.order}</td><td><strong>{e.name}</strong></td><td>{label(e.type)}</td><td className="num">{e.maxMarks}</td>
                    <td className="right"><button type="button" className="link-btn" style={{ color: 'var(--danger)' }} onClick={() => run(() => api(`/settings/exams/${e._id}`, { method: 'DELETE' }), 'Exam deleted')}>Delete</button></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Async>
      </Card>
    </div>
  );
}
