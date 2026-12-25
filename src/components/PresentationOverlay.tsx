import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Presentation,
  RotateCcw,
  X,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { PRESENTATION_STEPS } from '../data/patientsData';
import { PageRoute } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { isTicketClosed } from '../utils/caseRules';

interface PresentationOverlayProps {
  onNavigate: (route: PageRoute) => void;
}

const TOTAL_SECONDS = PRESENTATION_STEPS.reduce((sum, s) => sum + s.durationSec, 0);

export const PresentationOverlay: React.FC<PresentationOverlayProps> = ({
  onNavigate,
}) => {
  const {
    presentationOpen,
    startPresentationSession,
    applyPresentationStep,
    endPresentationSession,
    presentationBackupSummary,
    patients,
    tickets,
  } = useJamin();

  const [stepIdx, setStepIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);

  const step = PRESENTATION_STEPS[stepIdx];

  // Start temporary backup copy once when opening presentation mode
  useEffect(() => {
    if (!presentationOpen) return;
    setStepIdx(0);
    setElapsedSec(0);
    setPaused(false);
    startPresentationSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentationOpen]);

  // Apply real state mutation, navigate, scroll and highlight target element on each step
  useEffect(() => {
    if (!presentationOpen || !step) return;
    applyPresentationStep(step.key);
    onNavigate(step.route);

    const timer = window.setTimeout(() => {
      document.querySelectorAll('.demo-highlight').forEach((el) => {
        el.classList.remove('demo-highlight');
      });
      if (step.targetSelector) {
        const target = document.querySelector(step.targetSelector);
        if (target instanceof HTMLElement) {
          target.classList.add('demo-highlight');
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      document.querySelectorAll('.demo-highlight').forEach((el) => {
        el.classList.remove('demo-highlight');
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentationOpen, stepIdx]);

  // Auto-advance timer
  useEffect(() => {
    if (!presentationOpen || paused) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= TOTAL_SECONDS) {
          setPaused(true);
          return TOTAL_SECONDS;
        }
        let acc = 0;
        for (let i = 0; i < PRESENTATION_STEPS.length; i++) {
          acc += PRESENTATION_STEPS[i].durationSec;
          if (next < acc) {
            setStepIdx(i);
            break;
          }
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [presentationOpen, paused]);

  if (!presentationOpen) return null;

  const goToStep = (idx: number) => {
    const clamped = Math.max(0, Math.min(PRESENTATION_STEPS.length - 1, idx));
    let acc = 0;
    for (let i = 0; i < clamped; i++) {
      acc += PRESENTATION_STEPS[i].durationSec;
    }
    setStepIdx(clamped);
    setElapsedSec(acc);
  };

  const handleReset = () => {
    startPresentationSession();
    setStepIdx(0);
    setElapsedSec(0);
    setPaused(false);
  };

  const pct = Math.min(100, Math.round((elapsedSec / TOTAL_SECONDS) * 100));
  const isSummary = step.key === 'ringkasan';

  const afterNonaktif = patients.filter((p) => p.status === 'nonaktif').length;
  const afterActiveComplete = patients.filter(
    (p) => p.status === 'aktif' && p.dataTasks.every((t) => t.companionConfirmed)
  ).length;
  const afterOpenTickets = tickets.filter((t) => !isTicketClosed(t)).length;

  return (
    <>
      {/* Final Summary Dialog via Portal */}
      <ConfirmDialog
        open={isSummary}
        titleId="demo-summary-title"
        title="Ringkasan Akhir Mode Presentasi"
        icon={<CheckCircle2 className="w-6 h-6" aria-hidden="true" />}
        iconContainerClassName="bg-success text-white"
        onClose={endPresentationSession}
        footer={
          <>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[48px] px-5 py-2.5 rounded-md border border-outline text-primary font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
              <span>Ulangi Demo</span>
            </button>
            <button
              type="button"
              onClick={endPresentationSession}
              className="min-h-[48px] px-6 py-2.5 cmd-btn-gold cursor-pointer"
            >
              Selesai &amp; Pulihkan Data
            </button>
          </>
        }
      >
        <p className="text-on-surface leading-relaxed">
          Seluruh alur (alarm → lapor nonaktif → perisai retak → tiket terbuka →
          dokumen lengkap → persetujuan Koordinator → konfirmasi 4 segmen data →
          perisai pulih → dampak dasbor) telah dijalankan pada salinan sementara.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-surface-container p-4 text-center">
            <span className="text-surface-muted block font-medium">Status Nonaktif</span>
            <span className="font-headline text-headline-md text-primary tabular-nums">
              {presentationBackupSummary?.beforeNonaktif ?? afterNonaktif} → {afterNonaktif}
            </span>
          </div>
          <div className="rounded-xl bg-surface-container p-4 text-center">
            <span className="text-surface-muted block font-medium">Aktif &amp; Data 4/4</span>
            <span className="font-headline text-headline-md text-success tabular-nums">
              {presentationBackupSummary?.beforeActiveComplete ?? afterActiveComplete} → {afterActiveComplete}
            </span>
          </div>
          <div className="rounded-xl bg-surface-container p-4 text-center">
            <span className="text-surface-muted block font-medium">Tiket Terbuka</span>
            <span className="font-headline text-headline-md text-primary tabular-nums">
              {presentationBackupSummary?.beforeOpenTickets ?? afterOpenTickets} → {afterOpenTickets}
            </span>
          </div>
        </div>

        <p className="text-surface-muted">
          Menutup layar ini akan otomatis mengembalikan data asli Anda sebelum
          Mode Presentasi dimulai.
        </p>
      </ConfirmDialog>

      {/* Slim Bottom Presentation Control Bar */}
      <div
        role="region"
        aria-label="Kontrol Mode Presentasi"
        className="fixed bottom-16 md:bottom-0 inset-x-0 z-40 border-t-2 border-gold bg-surface dark:bg-[#051535] text-on-surface dark:text-white shadow-2xl"
      >
        <div className="h-1.5 w-full bg-surface-container dark:bg-blue/30">
          <div
            className="h-full bg-gradient-to-r from-gold to-sky-glow transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="max-w-[1400px] mx-auto px-3 sm:px-4 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Presentation className="w-5 h-5 text-secondary-dark dark:text-gold shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <span className="font-semibold text-primary dark:text-gold block truncate">
                {step.title}{' '}
                <span className="font-normal text-surface-muted dark:text-slate-300 tabular-nums">
                  ({stepIdx + 1}/{PRESENTATION_STEPS.length} · {elapsedSec}/{TOTAL_SECONDS} dtk)
                </span>
              </span>
              <p className="text-surface-muted dark:text-slate-200 truncate hidden sm:block">
                {step.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => goToStep(stepIdx - 1)}
              aria-label="Langkah sebelumnya"
              className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              <span className="hidden md:inline">Kembali</span>
            </button>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="min-h-[48px] px-3.5 rounded-md cmd-btn-gold inline-flex items-center gap-1 cursor-pointer"
            >
              {paused ? (
                <>
                  <Play className="w-5 h-5" aria-hidden="true" />
                  <span className="hidden sm:inline">Lanjut</span>
                </>
              ) : (
                <>
                  <Pause className="w-5 h-5" aria-hidden="true" />
                  <span className="hidden sm:inline">Jeda</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={stepIdx === PRESENTATION_STEPS.length - 1}
              onClick={() => goToStep(stepIdx + 1)}
              aria-label="Langkah berikutnya"
              className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <span className="hidden md:inline">Berikutnya</span>
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Ulangi demo"
              className="min-w-[48px] min-h-[48px] rounded-md border border-outline-variant dark:border-sky-glow/25 inline-flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Tutup Mode Presentasi dan pulihkan data"
              onClick={endPresentationSession}
              className="min-w-[48px] min-h-[48px] rounded-md border border-error/60 text-error inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
