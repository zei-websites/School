import Modal from './Modal.jsx';
import Button from './Button.jsx';

export default function ConfirmModal({ title = 'Please confirm', message, confirmText = 'Confirm', danger, busy, onConfirm, onClose }) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={busy}>{busy ? 'Please wait...' : confirmText}</Button>
        </>
      }
    >
      <p>{message}</p>
    </Modal>
  );
}
