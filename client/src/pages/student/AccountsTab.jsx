import { useState } from 'react';
import { Wallet, Pencil } from 'lucide-react';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ROLES } from '../../config/constants.js';
import Card from '../../components/ui/Card.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Field from '../../components/ui/Field.jsx';
import PaymentModal from './PaymentModal.jsx';
import Receipt from './Receipt.jsx';
import ReasonModal from './ReasonModal.jsx';
import { money, fmtDate, fmtDateTime, label } from '../../utils/format.js';

export default function AccountsTab({ data, reload }) {
  const { user } = useAuth();
  const toast = useToast();
  const a = data.accounts;
  const enrollmentId = data.basic.enrollmentId;
  const locked = data.basic.year.isLocked;
  const isDean = user.role === ROLES.DEAN;
  const [selected, setSelected] = useState([]);
  const [paying, setPaying] = useState(false);
  const [receiptId, setReceiptId] = useState(null);
  const [waive, setWaive] = useState(null);
  const [cancel, setCancel] = useState(null);
  const [disc, setDisc] = useState(null);

  const payable = a.months.filter((m) => m.totalDue > 0);
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const chosen = a.months.filter((m) => selected.includes(m._id));
  const discountText = a.discount?.type === 'NONE' || !a.discount ? 'No discount' : `${a.discount.type === 'PERCENT' ? `${a.discount.value}%` : `${money(a.discount.value)} / month`}${a.discount.reason ? ` (${a.discount.reason})` : ''}`;

  return (
    <div className="stack">
      <div className="grid cols-4">
        <StatCard label="Total fee (this year)" value={money(a.summary.totalFee)} sub={a.previousDues ? `Includes previous dues ${money(a.previousDues)}` : undefined} />
        <StatCard tone="accent" label="Paid" value={money(a.summary.totalPaid)} />
        <StatCard label="Late fine (net)" value={money(a.summary.totalFine)} />
        <StatCard tone="danger" label="Balance due" value={money(a.summary.totalDue)} />
      </div>

      <Card flush title="Monthly fee record"
        actions={<>
          <span className="muted small">{discountText}</span>
          {!locked && <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setDisc({ type: a.discount?.type || 'NONE', value: a.discount?.value || 0 })}>Discount</Button>}
          <Button variant="ghost" size="sm" onClick={() => setSelected(payable.map((m) => m._id))} disabled={!payable.length}>Select all due</Button>
          <Button size="sm" icon={Wallet} disabled={!chosen.length || locked} onClick={() => setPaying(true)}>Collect payment ({chosen.length})</Button>
        </>}>
        <div className="table-wrap">
          <table>
            <thead><tr><th></th><th>Month</th><th>Due date</th><th className="num">Fee</th><th className="num">Paid</th><th className="num">Late fine</th><th className="num">Balance</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {a.months.map((m) => (
                <tr key={m._id}>
                  <td>{m.totalDue > 0 && <input type="checkbox" checked={selected.includes(m._id)} onChange={() => toggle(m._id)} aria-label={`Select ${m.monthLabel}`} />}</td>
                  <td><strong>{m.monthLabel}</strong><div className="muted small">{m.heads.map((h) => `${h.name} ${money(h.amount)}`).join(', ')}</div></td>
                  <td>{fmtDate(m.dueDate)}{m.daysLate > 0 && <div className="small" style={{ color: 'var(--danger)' }}>{m.daysLate} days late</div>}</td>
                  <td className="num">{money(m.netAmount)}{m.netAmount < m.baseAmount && <div className="muted small">after discount</div>}</td>
                  <td className="num">{money(m.principalPaid + m.finePaid)}</td>
                  <td className="num">{money(m.fineDue)}{m.fineWaived > 0 && <div className="muted small">{money(m.fineWaived)} waived</div>}</td>
                  <td className="num"><strong>{money(m.totalDue)}</strong>{m.carriedAmount > 0 && <div className="muted small">{money(m.carriedAmount)} carried forward</div>}</td>
                  <td><Badge status={m.status} /></td>
                  <td>{isDean && m.fineDue > 0 && !locked && <button type="button" className="link-btn" onClick={() => setWaive(m)}>Waive fine</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card flush title="Payment history">
        <div className="table-wrap" style={{ maxHeight: '20rem' }}>
          <table>
            <thead><tr><th>Receipt</th><th>Date</th><th>Months</th><th>Mode</th><th className="num">Amount</th><th>Received by</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {a.payments.length === 0 && <tr><td colSpan="8" className="muted">No payments yet.</td></tr>}
              {a.payments.map((p) => (
                <tr key={p._id}>
                  <td><button type="button" className="link-btn" onClick={() => setReceiptId(p._id)}>{p.receiptNo}</button></td>
                  <td className="nowrap">{fmtDateTime(p.paymentDate)}</td>
                  <td className="small">{p.items.map((i) => i.monthLabel.split(' ')[0]).join(', ')}</td>
                  <td>{label(p.mode)}</td>
                  <td className="num">{money(p.totalAmount)}</td>
                  <td>{p.receivedByName}</td>
                  <td><Badge status={p.status} /></td>
                  <td>{p.status === 'ACTIVE' && !locked && <button type="button" className="link-btn" style={{ color: 'var(--danger)' }} onClick={() => setCancel(p)}>Cancel</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {paying && <PaymentModal enrollmentId={enrollmentId} months={chosen} onClose={() => setPaying(false)} onDone={(p) => { setPaying(false); setSelected([]); reload(); setReceiptId(p._id); }} />}
      {receiptId && <Receipt paymentId={receiptId} onClose={() => setReceiptId(null)} />}
      {waive && (
        <ReasonModal title={`Waive late fine: ${waive.monthLabel}`} confirmText="Waive fine" description={`Fine due: ${money(waive.fineDue)}. The full fine will be waived.`}
          onClose={() => setWaive(null)}
          onSubmit={async (reason) => { await api(`/fees/ledgers/${waive._id}/waive-fine`, { method: 'POST', body: { reason } }); toast.success('Fine waived'); setWaive(null); reload(); }} />
      )}
      {cancel && (
        <ReasonModal danger title={`Cancel receipt ${cancel.receiptNo}`} confirmText="Cancel receipt" description="The receipt stays in the records as CANCELLED and the dues come back."
          onClose={() => setCancel(null)}
          onSubmit={async (reason) => { await api(`/fees/payments/${cancel._id}/cancel`, { method: 'POST', body: { reason } }); toast.success('Receipt cancelled'); setCancel(null); reload(); }} />
      )}
      {disc && (
        <ReasonModal title="Change discount" confirmText="Save discount" description="Applies only to months that are not paid yet."
          onClose={() => setDisc(null)}
          onSubmit={async (reason) => { const r = await api(`/fees/enrollments/${enrollmentId}/discount`, { method: 'PATCH', body: { type: disc.type, value: Number(disc.value) || 0, reason } }); toast.success(`Discount updated for ${r.updatedMonths} month(s)`); setDisc(null); reload(); }}>
          <div className="form-grid">
            <Field label="Type"><select value={disc.type} onChange={(e) => setDisc({ ...disc, type: e.target.value })}><option value="NONE">No discount</option><option value="PERCENT">Percentage (%)</option><option value="FLAT">Flat per month</option></select></Field>
            {disc.type !== 'NONE' && <Field label="Value"><input type="number" min="0" value={disc.value} onChange={(e) => setDisc({ ...disc, value: e.target.value })} /></Field>}
          </div>
        </ReasonModal>
      )}
    </div>
  );
}
