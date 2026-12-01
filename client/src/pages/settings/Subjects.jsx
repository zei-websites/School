import { useState } from 'react';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useMeta } from '../../context/MetaContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Async, Empty } from '../../components/ui/State.jsx';

export default function Subjects() {
  const { classes } = useMeta();
  const toast = useToast();
  const [classId, setClassId] = useState('');
  const [name, setName] = useState('');
  const { data, loading, error, reload } = useApi('/settings/subjects', { class: classId }, { enabled: !!classId });
  const run = async (fn, ok) => { try { await fn(); toast.success(ok); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <Card title="Subjects (class-wise)" actions={<select className="input" style={{ width: '12rem' }} value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Select class</option>{classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>}>
      {!classId ? <Empty text="Select a class to manage its subjects." /> : (
        <Async loading={loading} error={error} reload={reload}>
          <div className="row" style={{ marginBottom: '1rem' }}>
            <input className="input" style={{ maxWidth: '16rem' }} placeholder="New subject name" value={name} onChange={(e) => setName(e.target.value)} />
            <Button size="sm" disabled={!name.trim()} onClick={() => run(async () => { await api('/settings/subjects', { method: 'POST', body: { name: name.trim(), schoolClass: classId } }); setName(''); }, 'Subject added')}>Add subject</Button>
          </div>
          <div className="row">
            {(data || []).map((s) => (
              <span key={s._id} className="badge green" style={{ padding: '0.375rem 0.875rem' }}>{s.name}
                <button type="button" className="link-btn" style={{ marginLeft: '0.625rem', color: 'var(--danger)' }} onClick={() => run(() => api(`/settings/subjects/${s._id}`, { method: 'DELETE' }), 'Subject deleted')} aria-label={`Delete ${s.name}`}>×</button></span>
            ))}
            {data?.length === 0 && <span className="muted">No subjects yet.</span>}
          </div>
        </Async>
      )}
    </Card>
  );
}
