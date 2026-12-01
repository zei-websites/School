import { useState } from 'react';
import { api } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { PAYMENT_MODES } from '../../config/constants.js';
import Modal from '../../components/ui/Modal.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import { money, label } from '../../utils/format.js';

export default function PaymentModal({ enrollmentId, months, onClose, onDone }) {
  const toast = useToast();
  const [amounts, setAmounts] = useState(Object.fromEntries(months.map((m) => [m._id, m.totalDue])));
  const [mode, setMode] = useState('CASH');
  const [reference, setReference] = useState('');
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const total = months.reduce((s, m) => s + (Number(amounts[m._id]) || 0), 0);

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      const items = months.map((m) => ({ ledgerId: m._id, amount: Number(amounts[m._id]) })).filter((i) => i.amount > 0);
      if (!items.length) throw new Error('Enter an amount to collect');
      const p = await api('/fees/payments', { method: 'POST', body: { enrollmentId, items, mode, reference, remarks } });
      toast.success(`Payment saved. Receipt ${p.receiptNo}`);
      onDone(p);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <Modal wide title="Collect payment" onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit} disabled={busy || total <= 0}>{busy ? 'Saving...' : `Collect ${money(total)}`}</Button></>}>
      <div className="table-wrap" style={{ maxHeight: '18rem' }}>
        <table>
          <thead><tr><th>Month</th><th className="num">Fee due</th><th className="num">Late fine</th><th className="num">Total due</th><th className="num">Collect now</th></tr></thead>
          <tbody>
            {months.map((m) => (
              <tr key={m._id}>
                <td>{m.monthLabel}</td><td className="num">{money(m.principalDue)}</td><td className="num">{money(m.fineDue)}</td><td className="num">{money(m.totalDue)}</td>
                <td className="num"><input className="input" style={{ width: '8rem', textAlign: 'right' }} type="number" min="0" max={m.totalDue} value={amounts[m._id]} onChange={(e) => setAmounts({ ...amounts, [m._id]: e.target.value })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small" style={{ margin: '0.75rem 0 1rem' }}>Late fine is paid first, then the monthly fee.</p>
      <div className="form-grid">
        <Field label="Payment mode"><select value={mode} onChange={(e) => setMode(e.target.value)}>{PAYMENT_MODES.map((m) => <option key={m} value={m}>{label(m)}</option>)}</select></Field>
        {mode !== 'CASH' && <Field label={mode === 'CHEQUE' ? 'Cheque number' : 'Transaction ID'}><input value={reference} onChange={(e) => setReference(e.target.value)} /></Field>}
        <Field label="Remarks"><input value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
      </div>
      {error && <div className="alert error" style={{ marginTop: '1rem' }}>{error}</div>}
    </Modal>
  );
}
