import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';
import './ui.css';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** center: hộp thoại giữa màn hình · drawer: ngăn kéo từ cạnh phải */
  variant?: 'center' | 'drawer';
}

/** Hộp thoại dùng <dialog> gốc: tự khoá focus, đóng bằng Esc, bấm nền để đóng. */
export function Dialog({ open, onClose, title, children, variant = 'center' }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`dialog dialog--${variant}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className="dialog__panel">
          <div className="dialog__head">
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
              <Icon name="close" />
            </button>
          </div>
          <div className="dialog__body">{children}</div>
        </div>
      )}
    </dialog>
  );
}
