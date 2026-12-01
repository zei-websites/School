import { useState } from 'react';
import Modal from '../../components/ui/Modal.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';

// Asks for a reason (required for cancelling receipts, waiving fines, changing discounts)
export default function ReasonModal({ title, description, confirmText = 'Confirm', danger, children, onSubmit, onClose }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => {
    if (reason.trim().length < 3) return setError('Please write a reason');
    setBusy(true);
    setError('');
    try { await onSubmit(reason.trim()); } catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <Modal title={title} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} onClick={go} disabled={busy}>{busy ? 'Please wait...' : confirmText}</Button></>}>
      {description && <p className="muted" style={{ marginBottom: '1rem' }}>{description}</p>}
      <div className="stack">
        {children}
        <Field label="Reason" required><textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="This will be saved in the audit log" /></Field>
        {error && <div className="alert error">{error}</div>}
      </div>
    </Modal>
  );
}
