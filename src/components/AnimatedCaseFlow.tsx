import React from 'react';
import { BottleneckStageKey } from '../types';
import { maskSmallCount } from '../utils/analytics';

interface AnimatedCaseFlowProps {
  bars: {
    key: BottleneckStageKey;
    label: string;
    rawCount: number;
    displayCount: string;
  }[];
  topStage: BottleneckStageKey | null;
  selectedStage: BottleneckStageKey | 'semua';
  onSelectStage: (stage: BottleneckStageKey) => void;
}

export const AnimatedCaseFlow: React.FC<AnimatedCaseFlowProps> = ({
  bars,
  topStage,
  selectedStage,
  onSelectStage,
}) => {
  return (
    <div className="cmd-card p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-headline text-headline-md text-primary dark:text-white">
            Aliran Kasus Langsung
          </h2>
          <p className="text-surface-muted dark:text-slate-200">
            Aliran melambat pada tahap yang paling padat. Ketuk tahap untuk menyaring seluruh halaman.
          </p>
        </div>
        {selectedStage !== 'semua' && (
          <button
            type="button"
            onClick={() => onSelectStage(selectedStage)}
            className="min-h-[48px] px-4 rounded-md border border-gold text-primary dark:text-gold font-semibold cursor-pointer hover:bg-surface-warm dark:hover:bg-amber-950/40"
          >
            Hapus Filter Tahap
          </button>
        )}
      </div>

      <div className="w-full overflow-x-auto pb-2">
        <div className="min-w-[760px] flex items-center justify-between gap-2">
          {bars.map((bar, idx) => {
            const isBlocked = bar.key === topStage && bar.rawCount > 0;
            const isSelected = selectedStage === bar.key;
            return (
              <React.Fragment key={bar.key}>
                <button
                  type="button"
                  onClick={() => onSelectStage(bar.key)}
                  className={`flex-1 rounded-xl p-4 text-left flex flex-col gap-2 cursor-pointer transition-all border-2 ${
                    isSelected
                      ? 'bg-surface-warm dark:bg-amber-950/60 border-gold shadow-[0_0_20px_rgba(237,177,4,0.35)]'
                      : isBlocked
                        ? 'bg-surface-warm/70 dark:bg-amber-950/35 border-gold/70'
                        : 'cmd-subsurface border-outline-variant dark:border-sky-glow/20 hover:border-sky-glow/60'
                  }`}
                >
                  <span className="font-semibold text-primary dark:text-white leading-tight">
                    {bar.label}
                  </span>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-primary dark:text-gold tabular-nums">
                      {bar.displayCount === String(bar.rawCount)
                        ? maskSmallCount(bar.rawCount)
                        : bar.displayCount}
                    </span>
                    <span className="text-surface-muted dark:text-slate-300 font-medium">
                      {isBlocked ? 'Padat' : 'Lancar'}
                    </span>
                  </div>
                </button>

                {idx < bars.length - 1 && (
                  <svg
                    viewBox="0 0 44 24"
                    className="w-11 h-6 shrink-0"
                    aria-hidden="true"
                  >
                    <line
                      x1="0"
                      y1="12"
                      x2="44"
                      y2="12"
                      stroke={isBlocked ? 'rgba(237,177,4,0.3)' : 'rgba(56,189,248,0.28)'}
                      strokeWidth="4"
                    />
                    <line
                      x1="0"
                      y1="12"
                      x2="44"
                      y2="12"
                      stroke={isBlocked ? '#EDB104' : '#38BDF8'}
                      strokeWidth="3"
                      strokeDasharray="8 8"
                      className={isBlocked ? 'animate-flow-slow' : 'animate-flow-fast'}
                    />
                  </svg>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
