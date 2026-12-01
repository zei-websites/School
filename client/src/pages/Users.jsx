import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ROLE_LABEL } from '../config/constants.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Modal from '../components/ui/Modal.jsx';
import Field from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import { Async } from '../components/ui/State.jsx';
import { fmtDateTime } from '../utils/format.js';

export default function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useApi('/users');
  const [adding, setAdding] = useState(false);
  const [reset, setReset] = useState(null);
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'CLASS_TEACHER', phone: '' });
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');

  const create = async () => {
    setErr('');
    try { await api('/users', { method: 'POST', body: f }); toast.success('User created'); setAdding(false); setF({ name: '', email: '', password: '', role: 'CLASS_TEACHER', phone: '' }); reload(); }
    catch (e) { setErr(e.message); }
  };
  const toggle = async (u) => {
    try { await api(`/users/${u.id}`, { method: 'PATCH', body: { isActive: !u.isActive } }); toast.success(u.isActive ? 'User disabled' : 'User enabled'); reload(); }
    catch (e) { toast.error(e.message); }
  };
  const doReset = async () => {
    setErr('');
    try { await api(`/users/${reset.id}/reset-password`, { method: 'POST', body: { newPassword: pw } }); toast.success('Password reset'); setReset(null); setPw(''); }
    catch (e) { setErr(e.message); }
  };

  return (
    <>
      <PageHeader title="Users" subtitle="One login per person. Disable an account as soon as a staff member leaves." actions={<Button icon={Plus} onClick={() => setAdding(true)}>Add user</Button>} />
      <Card flush>
        <Async loading={loading} error={error} reload={reload}>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Last login</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {(data || []).map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong></td><td>{u.email}</td><td>{ROLE_LABEL[u.role]}</td><td>{fmtDateTime(u.lastLoginAt)}</td>
                    <td><Badge tone={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Active' : 'Disabled'}</Badge></td>
                    <td className="right">
                      <button type="button" className="link-btn" onClick={() => { setReset(u); setErr(''); }}>Reset password</button>
                      {u.id !== me.id && <>{' · '}<button type="button" className="link-btn" style={{ color: u.isActive ? 'var(--danger)' : undefined }} onClick={() => toggle(u)}>{u.isActive ? 'Disable' : 'Enable'}</button></>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Async>
      </Card>
      {adding && (
        <Modal title="Add user" onClose={() => setAdding(false)} footer={<><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button><Button onClick={create}>Create user</Button></>}>
          <div className="form-grid">
            <Field label="Full name" required><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Email" required><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Role" required><select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Phone"><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="Temporary password" required hint="At least 8 characters with a letter and a number"><input type="text" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
          </div>
          {err && <div className="alert error mt">{err}</div>}
        </Modal>
      )}
      {reset && (
        <Modal title={`Reset password: ${reset.name}`} onClose={() => setReset(null)} footer={<><Button variant="ghost" onClick={() => setReset(null)}>Cancel</Button><Button onClick={doReset}>Reset</Button></>}>
          <Field label="New password" hint="At least 8 characters with a letter and a number"><input type="text" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          {err && <div className="alert error mt">{err}</div>}
        </Modal>
      )}
    </>
  );
}
