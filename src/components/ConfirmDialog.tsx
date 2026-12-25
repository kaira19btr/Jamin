import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface ConfirmDialogProps {
  open: boolean;
  titleId: string;
  title: string;
  icon: React.ReactNode;
  iconContainerClassName?: string;
  maxWidthClassName?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  titleId,
  title,
  icon,
  iconContainerClassName = 'bg-primary text-on-primary',
  maxWidthClassName = 'max-w-lg',
  onClose,
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[100] bg-primary-deep/75 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-surface text-on-surface rounded-2xl border border-outline-variant ${maxWidthClassName} w-full max-h-[90vh] overflow-y-auto p-6 flex flex-col gap-4 shadow-2xl animate-page-enter`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${iconContainerClassName}`}
          >
            {icon}
          </div>
          <h2 id={titleId} className="font-headline text-headline-md text-primary">
            {title}
          </h2>
        </div>

        <div className="flex flex-col gap-3">{children}</div>

        <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2 border-t border-outline-variant">
          {footer}
        </div>
      </div>
    </div>,
    document.body
  );
};
