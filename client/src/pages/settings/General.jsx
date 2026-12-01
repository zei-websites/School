import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import { useMeta } from '../../context/MetaContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Card from '../../components/ui/Card.jsx';
import Field from '../../components/ui/Field.jsx';
import Button from '../../components/ui/Button.jsx';
import { money } from '../../utils/format.js';

export default function General() {
  const { settings, reload } = useMeta();
  const toast = useToast();
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (settings) setF({ ...settings, houses: settings.houses.join(', ') }); }, [settings]);
  if (!f) return null;

  const num = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const fine = (k) => (e) => setF({ ...f, lateFine: { ...f.lateFine, [k]: e.target.value } });
  const L = f.lateFine;
  const example = (days) => { const n = Number(L.fixedAmount) + Number(L.perDay) * Math.max(0, days - Number(L.graceDays)); return Number(L.maxCap) > 0 ? Math.min(n, Number(L.maxCap)) : n; };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/settings/general', { method: 'PUT', body: {
        schoolName: f.schoolName, transportFee: Number(f.transportFee), dueDay: Number(f.dueDay), passPercent: Number(f.passPercent),
        lateFine: { fixedAmount: Number(L.fixedAmount), perDay: Number(L.perDay), graceDays: Number(L.graceDays), maxCap: Number(L.maxCap) },
        houses: f.houses.split(',').map((h) => h.trim()).filter(Boolean),
      } });
      toast.success('Settings saved');
      reload();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <form className="stack" onSubmit={save}>
      <Card title="School">
        <div className="form-grid">
          <Field label="School name"><input value={f.schoolName} onChange={num('schoolName')} required /></Field>
          <Field label="Pass percentage (per subject)"><input type="number" min="0" max="100" value={f.passPercent} onChange={num('passPercent')} /></Field>
          <Field label="Houses" hint="Separate with commas"><input value={f.houses} onChange={num('houses')} /></Field>
        </div>
      </Card>
      <Card title="Fees">
        <div className="form-grid">
          <Field label="Transport fee (₹ per month)" hint="One fixed amount for every student who uses transport"><input type="number" min="0" value={f.transportFee} onChange={num('transportFee')} /></Field>
          <Field label="Monthly fee due day" hint="Day of the month (1 to 28)"><input type="number" min="1" max="28" value={f.dueDay} onChange={num('dueDay')} /></Field>
        </div>
      </Card>
      <Card title="Late fine rule">
        <div className="form-grid">
          <Field label="Fixed fine (₹, charged once)"><input type="number" min="0" value={L.fixedAmount} onChange={fine('fixedAmount')} /></Field>
          <Field label="Extra fine per late day (₹)"><input type="number" min="0" value={L.perDay} onChange={fine('perDay')} /></Field>
          <Field label="Grace days" hint="Days after the due date before fine starts"><input type="number" min="0" value={L.graceDays} onChange={fine('graceDays')} /></Field>
          <Field label="Maximum fine (₹)" hint="0 means no limit"><input type="number" min="0" value={L.maxCap} onChange={fine('maxCap')} /></Field>
        </div>
        <p className="muted small mt">Example: if a month is paid 1 day late the fine is {money(example(1))}, 5 days late {money(example(5))}, 30 days late {money(example(30))}.</p>
      </Card>
      <div><Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save settings'}</Button></div>
    </form>
  );
}
