import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, CheckCircle2, Clock, Info, UserCheck, X } from 'lucide-react';
import { useJamin } from '../context/JaminContext';

const TONE_CLASSES: Record<string, string> = {
  success: 'bg-success-container text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  danger: 'bg-error-container text-on-error-container',
  gold: 'bg-gold text-on-secondary',
  info: 'bg-surface-container text-primary dark:bg-blue/40 dark:text-sky-glow',
};

export const DetailDrawer: React.FC = () => {
  const { detailPayload, closeDetail } = useJamin();

  useEffect(() => {
    if (!detailPayload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDetail();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailPayload, closeDetail]);

  if (!detailPayload || typeof document === 'undefined') return null;

  const toneClass = TONE_CLASSES[detailPayload.statusTone ?? 'info'];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-drawer-title"
      className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDetail();
      }}
    >
      <div className="w-full max-w-lg bg-surface dark:bg-[#06183b] text-on-surface dark:text-white h-full max-h-screen overflow-y-auto border-l border-outline-variant dark:border-sky-glow/25 p-6 flex flex-col gap-5 shadow-2xl animate-page-enter">
        <div className="flex items-start justify-between gap-4 border-b border-outline-variant dark:border-sky-glow/20 pb-4">
          <div className="flex flex-col gap-1 min-w-0">
            {detailPayload.subtitle && (
              <span className="text-[16px] font-medium text-surface-muted dark:text-sky-glow">
                {detailPayload.subtitle}
              </span>
            )}
            <h2
              id="detail-drawer-title"
              className="font-headline text-headline-md text-primary dark:text-white"
            >
              {detailPayload.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDetail}
            aria-label="Tutup panel detail"
            className="min-w-[48px] min-h-[48px] rounded-md border border-outline-variant dark:border-sky-glow/25 flex items-center justify-center text-primary dark:text-white hover:bg-surface-container dark:hover:bg-blue/30 cursor-pointer shrink-0"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold ${toneClass}`}>
            <Info className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{detailPayload.status}</span>
          </span>
        </div>

        <div className="cmd-subsurface p-4 flex flex-col gap-2">
          <h3 className="font-semibold text-primary dark:text-gold">Arti</h3>
          <p className="text-[16px] leading-relaxed text-on-surface dark:text-slate-100">
            {detailPayload.meaning}
          </p>
        </div>

        <div className="cmd-subsurface p-4 flex flex-col gap-2">
          <h3 className="font-semibold text-primary dark:text-gold">Langkah berikutnya</h3>
          <p className="text-[16px] leading-relaxed text-on-surface dark:text-slate-100">
            {detailPayload.nextStep}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="cmd-subsurface p-4 flex items-start gap-3">
            <UserCheck className="w-5 h-5 text-primary dark:text-sky-glow shrink-0 mt-1" aria-hidden="true" />
            <div className="min-w-0">
              <span className="text-[16px] text-surface-muted dark:text-slate-300 block">
                Penanggung jawab
              </span>
              <span className="font-semibold text-on-surface dark:text-white break-words">
                {detailPayload.responsible}
              </span>
            </div>
          </div>

          <div className="cmd-subsurface p-4 flex items-start gap-3">
            <Calendar className="w-5 h-5 text-secondary-dark dark:text-gold shrink-0 mt-1" aria-hidden="true" />
            <div className="min-w-0">
              <span className="text-[16px] text-surface-muted dark:text-slate-300 block">
                Batas waktu
              </span>
              <span className="font-semibold text-on-surface dark:text-white tabular-nums break-words">
                {detailPayload.deadline}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="font-semibold text-primary dark:text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary dark:text-sky-glow" aria-hidden="true" />
            <span>Riwayat</span>
          </h3>
          <ul className="flex flex-col gap-2">
            {detailPayload.history.length > 0 ? (
              detailPayload.history.map((item, idx) => (
                <li
                  key={idx}
                  className="cmd-subsurface p-3 flex items-start gap-3"
                >
                  <CheckCircle2
                    className="w-5 h-5 text-success dark:text-emerald-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="font-semibold text-primary dark:text-gold block tabular-nums">
                      {item.date}
                    </span>
                    <span className="text-on-surface dark:text-slate-100 break-words">
                      {item.text}
                    </span>
                  </div>
                </li>
              ))
            ) : (
              <li className="cmd-subsurface p-3 text-surface-muted dark:text-slate-300">
                Belum ada riwayat tambahan yang tercatat.
              </li>
            )}
          </ul>
        </div>

        <div className="mt-auto pt-4 border-t border-outline-variant dark:border-sky-glow/20 flex flex-wrap gap-3 justify-end">
          <button
            type="button"
            onClick={closeDetail}
            className="min-h-[48px] px-6 py-3 rounded-md border border-outline dark:border-sky-glow/30 text-primary dark:text-white font-semibold cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
          >
            Tutup
          </button>
          {detailPayload.actionLabel && detailPayload.onAction && (
            <button
              type="button"
              onClick={() => {
                const fn = detailPayload.onAction;
                closeDetail();
                fn?.();
              }}
              className="min-h-[48px] px-6 py-3 cmd-btn-gold cursor-pointer"
            >
              {detailPayload.actionLabel}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
