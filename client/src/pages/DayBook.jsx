import { useEffect, useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { PAYMENT_MODES } from '../config/constants.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Field from '../components/ui/Field.jsx';
import Badge from '../components/ui/Badge.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { Async, Empty } from '../components/ui/State.jsx';
import Receipt from './student/Receipt.jsx';
import ReasonModal from './student/ReasonModal.jsx';
import { money, fmtDateTime, label } from '../utils/format.js';

export default function DayBook() {
  const toast = useToast();
  const today = new Date().toLocaleDateString('en-CA');
  const [f, setF] = useState({ from: today, to: today, mode: '', status: '', q: '' });
  const [page, setPage] = useState(1);
  const [receiptId, setReceiptId] = useState(null);
  const [cancel, setCancel] = useState(null);
  const dq = useDebounce(f.q);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => setPage(1), [f.from, f.to, f.mode, f.status, dq]);
  const { data, loading, error, reload } = useApi('/fees/payments', { ...f, q: dq, page, limit: 30 });
  const total = (data?.totalsByMode || []).reduce((s, m) => s + m.total, 0);

  return (
    <>
      <PageHeader title="Day book" subtitle="All receipts. Receipts are never deleted, only cancelled with a reason." />
      <div className="grid cols-4" style={{ marginBottom: '1rem' }}>
        <StatCard tone="accent" label="Total collected (filtered)" value={money(total)} />
        {PAYMENT_MODES.slice(0, 3).map((m) => <StatCard key={m} label={label(m)} value={money(data?.totalsByMode.find((x) => x.mode === m)?.total || 0)} />)}
      </div>
      <Card flush>
        <div className="filters" style={{ padding: '1.25rem 1.25rem 0' }}>
          <Field label="From"><input type="date" value={f.from} onChange={set('from')} /></Field>
          <Field label="To"><input type="date" value={f.to} onChange={set('to')} /></Field>
          <Field label="Mode"><select value={f.mode} onChange={set('mode')}><option value="">All</option>{PAYMENT_MODES.map((m) => <option key={m} value={m}>{label(m)}</option>)}</select></Field>
          <Field label="Status"><select value={f.status} onChange={set('status')}><option value="">All</option><option value="ACTIVE">Active</option><option value="CANCELLED">Cancelled</option></select></Field>
          <Field label="Search"><input value={f.q} onChange={set('q')} placeholder="Receipt no. or student" /></Field>
        </div>
        <Async loading={loading} error={error} reload={reload}>
          {data && (data.items.length === 0 ? <Empty text="No receipts for this filter." /> : (
            <>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Receipt</th><th>Date</th><th>Student</th><th>Months</th><th>Mode</th><th className="num">Amount</th><th>By</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {data.items.map((p) => (
                      <tr key={p._id}>
                        <td><button type="button" className="link-btn" onClick={() => setReceiptId(p._id)}>{p.receiptNo}</button></td>
                        <td className="nowrap">{fmtDateTime(p.paymentDate)}</td>
                        <td>{p.student?.fullName}<div className="muted small">{p.student?.admissionNo}</div></td>
                        <td className="small">{p.items.map((i) => i.monthLabel.split(' ')[0]).join(', ')}</td>
                        <td>{label(p.mode)}</td><td className="num">{money(p.totalAmount)}</td><td>{p.receivedByName}</td>
                        <td><Badge status={p.status} /></td>
                        <td>{p.status === 'ACTIVE' && <button type="button" className="link-btn" style={{ color: 'var(--danger)' }} onClick={() => setCancel(p)}>Cancel</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={data.page} pages={data.pages} onChange={setPage} />
            </>
          ))}
        </Async>
      </Card>
      {receiptId && <Receipt paymentId={receiptId} onClose={() => setReceiptId(null)} />}
      {cancel && (
        <ReasonModal danger title={`Cancel receipt ${cancel.receiptNo}`} confirmText="Cancel receipt" description="The receipt stays in the records as CANCELLED and the dues come back."
          onClose={() => setCancel(null)}
          onSubmit={async (reason) => { await api(`/fees/payments/${cancel._id}/cancel`, { method: 'POST', body: { reason } }); toast.success('Receipt cancelled'); setCancel(null); reload(); }} />
      )}
    </>
  );
}
