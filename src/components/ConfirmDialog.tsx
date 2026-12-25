import React, { useEffect } from 'react';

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
  maxWidthClassName = 'max-w-md',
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

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 bg-primary-deep/70 flex items-center justify-center p-gutter-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-surface text-on-surface rounded-lg border border-outline-variant ${maxWidthClassName} w-full p-gutter-lg flex flex-col gap-gutter-md shadow-xl`}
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

        {children}

        <div className="flex flex-col sm:flex-row justify-end gap-gutter-md pt-2">
          {footer}
        </div>
      </div>
    </div>
  );
};
