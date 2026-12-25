import React from 'react';
import {
  CalendarClock,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  X,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import {
  TIME_END,
  TIME_START,
  formatDateId,
  isoToOffset,
  offsetToIso,
  totalTimeSpanDays,
} from '../utils/dateUtils';

export const MesinWaktuBar: React.FC = () => {
  const {
    currentDate,
    setCurrentDate,
    stepNextDay,
    resetTimeMachine,
    timePlaying,
    setTimePlaying,
    timeDrawerOpen,
    setTimeDrawerOpen,
  } = useJamin();

  if (!timeDrawerOpen) return null;

  const maxOffset = totalTimeSpanDays();
  const offset = isoToOffset(currentDate);

  return (
    <div
      role="region"
      aria-label="Mesin Waktu Simulasi"
      className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 w-[min(96vw,880px)] z-40 rounded-2xl border border-gold/70 bg-surface/95 dark:bg-[#06183b]/95 text-on-surface dark:text-white shadow-2xl p-4 sm:p-5 animate-page-enter"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-6 h-6 text-secondary-dark dark:text-gold shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-semibold text-primary dark:text-white leading-tight">
              Mesin Waktu
            </h2>
            <p className="text-surface-muted dark:text-sky-glow tabular-nums font-medium">
              {formatDateId(currentDate)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTimePlaying(!timePlaying)}
            className="min-h-[48px] px-4 rounded-md cmd-btn-gold inline-flex items-center gap-2 cursor-pointer"
          >
            {timePlaying ? (
              <>
                <Pause className="w-5 h-5" aria-hidden="true" />
                <span>Jeda</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5" aria-hidden="true" />
                <span>Putar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={stepNextDay}
            className="min-h-[48px] px-4 rounded-md border border-outline dark:border-sky-glow/30 bg-surface-container dark:bg-blue/30 text-primary dark:text-white font-semibold inline-flex items-center gap-2 cursor-pointer hover:brightness-105"
          >
            <SkipForward className="w-5 h-5" aria-hidden="true" />
            <span>Hari Berikutnya</span>
          </button>

          <button
            type="button"
            onClick={resetTimeMachine}
            className="min-h-[48px] px-4 rounded-md border border-outline dark:border-sky-glow/30 text-primary dark:text-white font-semibold inline-flex items-center gap-2 cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
          >
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={() => setTimeDrawerOpen(false)}
            aria-label="Tutup Mesin Waktu"
            className="min-w-[48px] min-h-[48px] rounded-md border border-outline-variant dark:border-sky-glow/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="mesin-waktu-slider" className="sr-only">
          Geser tanggal simulasi dari 1 Maret sampai 30 September 2027
        </label>
        <input
          id="mesin-waktu-slider"
          type="range"
          min={0}
          max={maxOffset}
          value={offset}
          onChange={(e) => setCurrentDate(offsetToIso(Number(e.target.value)))}
          className="w-full h-3 accent-gold cursor-pointer"
        />
        <div className="flex justify-between text-surface-muted dark:text-slate-300 tabular-nums">
          <span>{formatDateId(TIME_START)}</span>
          <span>{formatDateId(TIME_END)}</span>
        </div>
      </div>
    </div>
  );
};
