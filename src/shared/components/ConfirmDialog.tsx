import type { ReactNode } from 'react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  children: ReactNode;
}

export function ConfirmDialog({ title, confirmLabel, onConfirm, onClose, children }: ConfirmDialogProps) {
  return (
    <Modal title={title} onClose={onClose} size="small">
      <div className="confirm-message muted">{children}</div>
      <div className="form-actions confirm-actions">
        <button type="button" className="btn btn-ghost btn-small" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn-danger btn-small" onClick={onConfirm} autoFocus>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
