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

/** Docked inline strip beneath sticky header so it NEVER covers Darurat or Mode Presentasi */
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
    <section
      role="region"
      aria-label="Mesin Waktu Simulasi"
      className="border-b-2 border-gold/70 bg-surface dark:bg-[#06183b] text-on-surface dark:text-white px-4 py-3 shadow-lg"
    >
      <div className="max-w-[1200px] mx-auto flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-secondary-dark dark:text-gold shrink-0" aria-hidden="true" />
            <span className="font-semibold text-primary dark:text-white">
              Mesin Waktu:
            </span>
            <span className="text-primary dark:text-gold tabular-nums font-bold">
              {formatDateId(currentDate)}
            </span>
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
              className="min-h-[48px] px-4 rounded-md border border-outline dark:border-sky-glow/30 bg-surface-container dark:bg-blue/30 text-primary dark:text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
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
            Geser tanggal simulasi dari 2 Maret sampai 30 September 2027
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
    </section>
  );
};
