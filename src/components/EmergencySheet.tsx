import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Building2,
  PhoneCall,
  Stethoscope,
  X,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { PageRoute } from '../types';

interface EmergencySheetProps {
  onNavigate: (route: PageRoute) => void;
}

export const EmergencySheet: React.FC<EmergencySheetProps> = ({ onNavigate }) => {
  const { emergencyOpen, setEmergencyOpen, activeTicket, escalateTicket } = useJamin();

  useEffect(() => {
    if (!emergencyOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEmergencyOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [emergencyOpen, setEmergencyOpen]);

  if (!emergencyOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="darurat-sheet-title"
      className="fixed inset-0 z-[100] bg-black/75 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setEmergencyOpen(false);
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-surface dark:bg-[#081533] text-on-surface dark:text-white rounded-2xl border-2 border-error p-6 flex flex-col gap-5 shadow-2xl animate-page-enter">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-error text-on-error flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 id="darurat-sheet-title" className="font-headline text-headline-md text-error dark:text-red-400">
                Panduan Darurat
              </h2>
              <p className="text-surface-muted dark:text-slate-200">
                Utamakan keselamatan pasien sekarang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEmergencyOpen(false)}
            aria-label="Tutup panduan darurat"
            className="min-w-[48px] min-h-[48px] rounded-md border border-outline-variant dark:border-red-400/40 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        <ol className="flex flex-col gap-3">
          <li className="rounded-lg bg-surface-warm dark:bg-amber-950/50 border border-gold p-4 flex items-start gap-3">
            <Stethoscope className="w-6 h-6 text-secondary-dark dark:text-gold shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-primary dark:text-gold">
                1. Tetap berangkat berobat
              </h3>
              <p className="text-on-surface dark:text-slate-100">
                Jangan menunda jadwal terapi atau kontrol rutin karena status kepesertaan.
              </p>
            </div>
          </li>

          <li className="rounded-lg bg-surface-container dark:bg-blue/25 border border-outline-variant dark:border-sky-glow/30 p-4 flex items-start gap-3">
            <Building2 className="w-6 h-6 text-primary dark:text-sky-glow shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-primary dark:text-white">
                2. Hubungi petugas fasilitas kesehatan
              </h3>
              <p className="text-on-surface dark:text-slate-100">
                Sampaikan jadwal kontrol Anda kepada petugas di loket atau unit pelayanan.
              </p>
            </div>
          </li>

          <li className="rounded-lg bg-error-container dark:bg-red-950/70 border-2 border-error p-4 flex items-start gap-3">
            <PhoneCall className="w-6 h-6 text-error dark:text-red-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-on-error-container dark:text-red-200">
                3. Segera ke IGD atau telepon 119
              </h3>
              <p className="text-on-error-container dark:text-red-100">
                Jika kondisi kritis atau gawat darurat, jangan menunggu berkas. Segera menuju IGD terdekat atau hubungi layanan darurat medis 119.
              </p>
            </div>
          </li>
        </ol>

        <div className="flex flex-wrap gap-3 justify-end pt-2">
          <a
            href="tel:119"
            className="min-h-[48px] px-5 py-3 rounded-md bg-error text-on-error font-semibold inline-flex items-center gap-2 hover:brightness-110"
          >
            <PhoneCall className="w-5 h-5" aria-hidden="true" />
            <span>Telepon 119</span>
          </a>
          {activeTicket && (
            <button
              type="button"
              onClick={() => {
                escalateTicket(activeTicket.id);
                setEmergencyOpen(false);
                onNavigate('jamin-urus');
              }}
              className="min-h-[48px] px-5 py-3 cmd-btn-gold cursor-pointer"
            >
              Aktifkan Jalur D ({activeTicket.id})
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
