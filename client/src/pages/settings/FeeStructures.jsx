import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useMeta } from '../../context/MetaContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Card from '../../components/ui/Card.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Field from '../../components/ui/Field.jsx';
import Button from '../../components/ui/Button.jsx';
import { Async } from '../../components/ui/State.jsx';
import { money } from '../../utils/format.js';

export default function FeeStructures() {
  const { years, activeYear, classes } = useMeta();
  const toast = useToast();
  const [year, setYear] = useState('');
  useEffect(() => { if (activeYear && !year) setYear(activeYear._id); }, [activeYear, year]);
  const { data, loading, error, reload } = useApi('/settings/fee-structures', { year }, { enabled: !!year });
  const [edit, setEdit] = useState(null);
  const byClass = new Map((data || []).map((s) => [s.schoolClass._id, s]));

  const save = async () => {
    try {
      const heads = edit.heads.filter((h) => h.name.trim()).map((h) => ({ name: h.name.trim(), amount: Number(h.amount) || 0, type: h.type }));
      await api('/settings/fee-structures', { method: 'PUT', body: { academicYear: year, schoolClass: edit.classId, heads } });
      toast.success('Fee structure saved. It applies to new admissions and promotions only.'); setEdit(null); reload();
    } catch (e) { toast.error(e.message); }
  };
  const setHead = (i, k, v) => setEdit({ ...edit, heads: edit.heads.map((h, x) => (x === i ? { ...h, [k]: v } : h)) });

  return (
    <div className="stack">
      <div className="alert">Fee structure is class-wise and year-wise. Changing it never changes fee months that were already created for students.</div>
      <Card flush title="Fee structure" actions={<select className="input" style={{ width: '10rem' }} value={year} onChange={(e) => setYear(e.target.value)}>{years.map((y) => <option key={y._id} value={y._id}>{y.name}</option>)}</select>}>
        <Async loading={loading} error={error} reload={reload}>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Class</th><th>Fee heads</th><th className="num">Monthly total</th><th></th></tr></thead>
              <tbody>
                {classes.map((c) => {
                  const s = byClass.get(c._id);
                  const monthly = s ? s.heads.filter((h) => h.type === 'MONTHLY').reduce((a, h) => a + h.amount, 0) : 0;
                  return (
                    <tr key={c._id}>
                      <td><strong>{c.name}</strong></td>
                      <td className="small">{s ? s.heads.map((h) => `${h.name} ${money(h.amount)}${h.type === 'ANNUAL' ? ' (annual)' : ''}`).join(', ') : <span style={{ color: 'var(--danger)' }}>Not set. Students cannot be admitted to this class.</span>}</td>
                      <td className="num">{s ? money(monthly) : '-'}</td>
                      <td className="right"><button type="button" className="link-btn" onClick={() => setEdit({ classId: c._id, name: c.name, heads: s ? s.heads.map((h) => ({ ...h })) : [{ name: 'Tuition Fee', amount: '', type: 'MONTHLY' }] })}>{s ? 'Edit' : 'Set up'}</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Async>
      </Card>
      {edit && (
        <Modal wide title={`Fee structure: ${edit.name}`} onClose={() => setEdit(null)} footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
          <div className="stack">
            {edit.heads.map((h, i) => (
              <div className="row" key={i} style={{ flexWrap: 'nowrap', alignItems: 'flex-end' }}>
                <Field label={i === 0 ? 'Fee head' : undefined} className="grow"><input value={h.name} onChange={(e) => setHead(i, 'name', e.target.value)} placeholder="Tuition Fee" /></Field>
                <Field label={i === 0 ? 'Amount (₹)' : undefined}><input type="number" min="0" value={h.amount} onChange={(e) => setHead(i, 'amount', e.target.value)} /></Field>
                <Field label={i === 0 ? 'Charged' : undefined}><select value={h.type} onChange={(e) => setHead(i, 'type', e.target.value)}><option value="MONTHLY">Every month</option><option value="ANNUAL">Once a year (April)</option></select></Field>
                <button type="button" className="icon-btn" onClick={() => setEdit({ ...edit, heads: edit.heads.filter((_, x) => x !== i) })} aria-label="Remove"><Trash2 /></button>
              </div>
            ))}
            <div><Button variant="ghost" size="sm" icon={Plus} onClick={() => setEdit({ ...edit, heads: [...edit.heads, { name: '', amount: '', type: 'MONTHLY' }] })}>Add fee head</Button></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
