import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';
import './modal.css';

interface ModalProps {
  title: string;
  size?: 'default' | 'small';
  onClose: () => void;
  children: ReactNode;
}

/** A modal dialog on the native <dialog>, which traps focus and closes on Escape. */
export function Modal({ title, size = 'default', onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const closeOnBackdrop = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === ref.current) onClose();
  };

  return (
    <dialog ref={ref} className={`modal modal-${size}`} aria-labelledby={titleId} onClose={onClose} onClick={closeOnBackdrop}>
      <div className="modal-body">
        <header className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
