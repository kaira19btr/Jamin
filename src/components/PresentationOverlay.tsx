import React, { useEffect, useState } from 'react';
import {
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

interface PresentationOverlayProps {
  onNavigate: (route: PageRoute) => void;
}

const TOTAL_SECONDS = PRESENTATION_STEPS.reduce((sum, s) => sum + s.durationSec, 0);

export const PresentationOverlay: React.FC<PresentationOverlayProps> = ({
  onNavigate,
}) => {
  const {
    presentationOpen,
    setPresentationOpen,
    setRole,
  } = useJamin();

  const [stepIdx, setStepIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);

  const step = PRESENTATION_STEPS[stepIdx];

  useEffect(() => {
    if (!presentationOpen) return;
    setRole(step.role);
    onNavigate(step.route);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentationOpen, stepIdx]);

  useEffect(() => {
    if (!presentationOpen || paused) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= TOTAL_SECONDS) {
          setPaused(true);
          return TOTAL_SECONDS;
        }
        // Check step boundaries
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
    setStepIdx(0);
    setElapsedSec(0);
    setPaused(false);
  };

  const pct = Math.min(100, Math.round((elapsedSec / TOTAL_SECONDS) * 100));

  return (
    <div
      role="region"
      aria-label="Mode Presentasi 90 Detik"
      className="fixed bottom-20 lg:bottom-5 right-4 left-4 lg:left-auto lg:w-[460px] z-40 rounded-2xl border-2 border-gold bg-surface/98 dark:bg-[#051535]/98 text-on-surface dark:text-white shadow-2xl p-5 flex flex-col gap-3 animate-page-enter"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Presentation className="w-6 h-6 text-secondary-dark dark:text-gold shrink-0" aria-hidden="true" />
          <div>
            <span className="font-semibold text-secondary-dark dark:text-gold block">
              Mode Presentasi · {elapsedSec} / {TOTAL_SECONDS} detik
            </span>
            <h2 className="font-headline text-headline-sm text-primary dark:text-white">
              {step.title}
            </h2>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup Mode Presentasi"
          onClick={() => setPresentationOpen(false)}
          className="min-w-[48px] min-h-[48px] rounded-md border border-outline-variant dark:border-sky-glow/25 flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <p className="text-on-surface dark:text-slate-100 leading-relaxed">
        {step.description}
      </p>

      <div className="w-full h-2.5 rounded-full bg-surface-container dark:bg-blue/30 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-gold to-sky-glow transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => goToStep(stepIdx - 1)}
            className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            <span>Kembali</span>
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="min-h-[48px] px-4 rounded-md cmd-btn-gold inline-flex items-center gap-1 cursor-pointer"
          >
            {paused ? (
              <>
                <Play className="w-5 h-5" aria-hidden="true" />
                <span>Lanjut</span>
              </>
            ) : (
              <>
                <Pause className="w-5 h-5" aria-hidden="true" />
                <span>Jeda</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={stepIdx === PRESENTATION_STEPS.length - 1}
            onClick={() => goToStep(stepIdx + 1)}
            className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <span>Berikutnya</span>
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="min-h-[48px] px-3 rounded-md border border-outline-variant dark:border-sky-glow/25 font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
};
