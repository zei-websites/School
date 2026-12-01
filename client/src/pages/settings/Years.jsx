import { useState } from 'react';
import { api } from '../../api/client.js';
import { useMeta } from '../../context/MetaContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Card from '../../components/ui/Card.jsx';
import Field from '../../components/ui/Field.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';

export default function Years() {
  const { years, reload } = useMeta();
  const toast = useToast();
  const [start, setStart] = useState(new Date().getFullYear() + 1);
  const name = `${start}-${String(Number(start) + 1).slice(2)}`;
  const run = async (fn, ok) => { try { await fn(); toast.success(ok); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="stack">
      <Card title="Add academic year (runs April to March)">
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <Field label="Starting year"><input type="number" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          <span className="muted" style={{ paddingBottom: '0.625rem' }}>Name: <strong>{name}</strong></span>
          <Button onClick={() => run(() => api('/settings/years', { method: 'POST', body: { name, startYear: Number(start) } }), 'Year added')}>Add year</Button>
        </div>
      </Card>
      <Card flush title="Academic years">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Year</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {years.map((y) => (
                <tr key={y._id}>
                  <td><strong>{y.name}</strong></td>
                  <td className="row">{y.isActive && <Badge tone="green">Active</Badge>}{y.isLocked && <Badge tone="yellow">Locked</Badge>}</td>
                  <td className="right">
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      {!y.isActive && <Button size="sm" variant="ghost" onClick={() => run(() => api(`/settings/years/${y._id}/activate`, { method: 'PATCH' }), `${y.name} is now active`)}>Make active</Button>}
                      <Button size="sm" variant="ghost" onClick={() => run(() => api(`/settings/years/${y._id}/toggle-lock`, { method: 'PATCH' }), y.isLocked ? 'Year unlocked' : 'Year locked')}>{y.isLocked ? 'Unlock' : 'Lock'}</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
