import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../../api/client.js';
import { useMeta } from '../../context/MetaContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Card from '../../components/ui/Card.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Field from '../../components/ui/Field.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmModal from '../../components/ui/ConfirmModal.jsx';

export default function Classes() {
  const { classes, reload } = useMeta();
  const toast = useToast();
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const [error, setError] = useState('');

  const save = async () => {
    setError('');
    try {
      const body = { name: edit.name, order: Number(edit.order), sections: edit.sections.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean) };
      if (edit._id) await api(`/settings/classes/${edit._id}`, { method: 'PUT', body });
      else await api('/settings/classes', { method: 'POST', body });
      toast.success('Class saved'); setEdit(null); reload();
    } catch (e) { setError(e.message); }
  };
  const remove = async () => { try { await api(`/settings/classes/${del._id}`, { method: 'DELETE' }); toast.success('Class deleted'); setDel(null); reload(); } catch (e) { toast.error(e.message); setDel(null); } };

  return (
    <Card flush title="Classes and sections" actions={<Button size="sm" icon={Plus} onClick={() => setEdit({ name: '', order: classes.length + 1, sections: 'A' })}>Add class</Button>}>
      <p className="muted small" style={{ padding: '0 1.25rem 1rem' }}>A class can have one section or many (A, B, C). Classes with a single section never show a section field anywhere. Order decides the next class during promotion.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Order</th><th>Class</th><th>Sections</th><th></th></tr></thead>
          <tbody>
            {classes.map((c) => (
              <tr key={c._id}><td>{c.order}</td><td><strong>{c.name}</strong></td><td>{c.sections.join(', ')}</td>
                <td className="right"><button type="button" className="link-btn" onClick={() => setEdit({ ...c, sections: c.sections.join(', ') })}>Edit</button>{' · '}<button type="button" className="link-btn" style={{ color: 'var(--danger)' }} onClick={() => setDel(c)}>Delete</button></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {edit && (
        <Modal title={edit._id ? 'Edit class' : 'Add class'} onClose={() => setEdit(null)} footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
          <div className="form-grid">
            <Field label="Class name"><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Class 5" /></Field>
            <Field label="Order (for promotion)"><input type="number" value={edit.order} onChange={(e) => setEdit({ ...edit, order: e.target.value })} /></Field>
            <Field label="Sections" hint="Separate with commas, e.g. A, B, C"><input value={edit.sections} onChange={(e) => setEdit({ ...edit, sections: e.target.value })} /></Field>
          </div>
          {error && <div className="alert error mt">{error}</div>}
        </Modal>
      )}
      {del && <ConfirmModal danger title="Delete class" message={`Delete ${del.name}? This only works if it has no students.`} confirmText="Delete" onConfirm={remove} onClose={() => setDel(null)} />}
    </Card>
  );
}
