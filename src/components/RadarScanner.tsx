import React from 'react';
import { CheckCircle2, Radio } from 'lucide-react';

interface RadarScannerProps {
  scanning: boolean;
  label: string;
}

export const RadarScanner: React.FC<RadarScannerProps> = ({ scanning, label }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex flex-col sm:flex-row items-center gap-5 cmd-card-warm p-5 overflow-hidden"
    >
      <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-sky-glow/40" />
        <div className="absolute inset-3 rounded-full border border-sky-glow/30" />
        <div className="absolute inset-6 rounded-full border border-sky-glow/20" />
        {scanning && (
          <>
            <div className="absolute inset-0 rounded-full border-2 border-gold/60 animate-radar-ring" />
            <div
              className="absolute inset-0 rounded-full animate-radar-spin"
              style={{
                background:
                  'conic-gradient(from 0deg, rgba(237,177,4,0.48) 0deg, rgba(56,189,248,0.0) 80deg)',
              }}
            />
          </>
        )}
        <div className="relative z-10 w-11 h-11 rounded-full bg-primary text-gold flex items-center justify-center shadow-lg">
          {scanning ? (
            <Radio className="w-6 h-6" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-6 h-6 text-emerald-300" aria-hidden="true" />
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1 text-center sm:text-left">
        <span className="font-semibold text-primary dark:text-gold text-[17px]">
          {scanning ? 'Radar mencatat laporan Anda...' : 'Laporan tercatat & tersinkron'}
        </span>
        <p className="text-on-surface dark:text-slate-100">{label}</p>
      </div>
    </div>
  );
};
