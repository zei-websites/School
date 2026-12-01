import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { ACTIVITY_CATEGORIES, LEVELS } from '../config/constants.js';
import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import Field from './ui/Field.jsx';
import { label } from '../utils/format.js';

// Add one extra-curricular entry. If `student` is given it is fixed, otherwise the user searches for a student.
export default function ActivityModal({ student, onClose, onSaved }) {
  const toast = useToast();
  const [picked, setPicked] = useState(student || null);
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const dq = useDebounce(q);
  const [f, setF] = useState({ category: 'SPORTS', title: '', level: 'SCHOOL', result: '', activityDate: '', venue: '', inCharge: '', remarks: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  useEffect(() => {
    if (picked || dq.trim().length < 2) return setResults([]);
    api('/activities/student-search', { params: { q: dq } }).then(setResults).catch(() => setResults([]));
  }, [dq, picked]);

  const submit = async (e) => {
    e.preventDefault();
    if (!picked) return setError('Please select a student');
    setBusy(true);
    setError('');
    try {
      const body = { ...f, studentId: picked.studentId };
      if (!body.activityDate) delete body.activityDate;
      await api('/activities', { method: 'POST', body });
      toast.success('Activity added');
      onSaved();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <Modal title="Add extra-curricular entry" onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" form="activity-form" disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></>}>
      <form id="activity-form" className="stack" onSubmit={submit}>
        {picked ? (
          <div className="row-between"><div><strong>{picked.name}</strong><div className="muted small">{picked.admissionNo}{picked.className ? ` · ${picked.className}${picked.section ? ` ${picked.section}` : ''}` : ''}</div></div>
            {!student && <button type="button" className="link-btn" onClick={() => setPicked(null)}>Change</button>}</div>
        ) : (
          <Field label="Student" required hint="Type at least 2 letters of the name or admission number">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search student" autoFocus />
            {results.length > 0 && (
              <div className="list card" style={{ padding: '0.5rem', marginTop: '0.375rem' }}>
                {results.map((r) => (
                  <button key={r.studentId} type="button" className="nav-item" onClick={() => setPicked(r)}>{r.name} <span className="muted" style={{ opacity: 1 }}>{r.className} {r.section} · {r.admissionNo}</span></button>
                ))}
              </div>
            )}
          </Field>
        )}
        <div className="form-grid">
          <Field label="Category" required><select value={f.category} onChange={set('category')}>{ACTIVITY_CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select></Field>
          <Field label="Activity / event name" required><input value={f.title} onChange={set('title')} placeholder="Cricket, Dance, Maths Olympiad..." required /></Field>
          <Field label="Level"><select value={f.level} onChange={set('level')}>{LEVELS.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select></Field>
          <Field label="Result / position"><input value={f.result} onChange={set('result')} placeholder="Winner, Runner-up, Captain..." /></Field>
          <Field label="Date"><input type="date" value={f.activityDate} onChange={set('activityDate')} /></Field>
          <Field label="Venue"><input value={f.venue} onChange={set('venue')} /></Field>
          <Field label="In-charge teacher"><input value={f.inCharge} onChange={set('inCharge')} /></Field>
          <Field label="Remarks"><input value={f.remarks} onChange={set('remarks')} /></Field>
        </div>
        {error && <div className="alert error">{error}</div>}
      </form>
    </Modal>
  );
}
