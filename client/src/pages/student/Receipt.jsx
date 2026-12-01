import { Printer } from 'lucide-react';
import { useApi } from '../../hooks/useApi.js';
import Modal from '../../components/ui/Modal.jsx';
import Button from '../../components/ui/Button.jsx';
import { Async } from '../../components/ui/State.jsx';
import { money, fmtDateTime, label } from '../../utils/format.js';

export default function Receipt({ paymentId, onClose }) {
  const { data: p, loading, error } = useApi(`/fees/payments/${paymentId}`);
  return (
    <Modal title="Fee receipt" onClose={onClose} footer={<Button icon={Printer} onClick={() => window.print()}>Print</Button>}>
      <Async loading={loading} error={error}>
        {p && (
          <div className="print-area" style={{ padding: '1.5rem', borderRadius: '0.75rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
              <h2>{p.schoolName}</h2>
              <p className="small">Fee receipt - Academic year {p.academicYear?.name}</p>
              {p.status === 'CANCELLED' && <p style={{ color: '#c00', fontWeight: 700, marginTop: '0.5rem' }}>CANCELLED: {p.cancelReason}</p>}
            </div>
            <div className="row-between small" style={{ marginBottom: '0.75rem' }}>
              <span><strong>Receipt no:</strong> {p.receiptNo}</span>
              <span><strong>Date:</strong> {fmtDateTime(p.paymentDate)}</span>
            </div>
            <p className="small"><strong>Student:</strong> {p.student?.fullName} ({p.student?.admissionNo})</p>
            <p className="small" style={{ marginBottom: '1rem' }}><strong>Class:</strong> {p.enrollment?.schoolClass?.name}{p.enrollment?.section ? ` - ${p.enrollment.section}` : ''}, Roll {p.enrollment?.rollNo}</p>
            <table>
              <thead><tr><th>Month</th><th className="num">Fee</th><th className="num">Late fine</th><th className="num">Total</th></tr></thead>
              <tbody>
                {p.items.map((i, idx) => (
                  <tr key={idx}><td>{i.monthLabel}</td><td className="num">{money(i.principal)}</td><td className="num">{money(i.fine)}</td><td className="num">{money(i.principal + i.fine)}</td></tr>
                ))}
                <tr className="total"><td colSpan="3">Total paid</td><td className="num">{money(p.totalAmount)}</td></tr>
              </tbody>
            </table>
            <p className="small" style={{ marginTop: '1rem' }}>Payment mode: {label(p.mode)}{p.reference ? ` (${p.reference})` : ''}</p>
            <p className="small">Received by: {p.receivedByName}</p>
          </div>
        )}
      </Async>
    </Modal>
  );
}
