import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { formatDateId } from '../utils/dateUtils';
import { PageRoute } from '../types';

interface NotificationCenterProps {
  onNavigate: (route: PageRoute) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  onNavigate,
}) => {
  const {
    role,
    notifications,
    visiblePatients,
    notificationsOpen,
    setNotificationsOpen,
    markNotificationRead,
    markAllNotificationsRead,
    selectActivePatient,
    selectActiveTicket,
  } = useJamin();

  useEffect(() => {
    if (!notificationsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotificationsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [notificationsOpen, setNotificationsOpen]);

  if (!notificationsOpen || typeof document === 'undefined') return null;

  const allowedIds = new Set(visiblePatients.map((p) => p.id));
  const scopedNotifs =
    role === 'koordinator'
      ? notifications
      : notifications.filter((n) => !n.patientId || allowedIds.has(n.patientId));

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-title"
      className="fixed inset-0 z-[100] bg-black/70 flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) setNotificationsOpen(false);
      }}
    >
      <div className="w-full max-w-md bg-surface dark:bg-[#06183b] text-on-surface dark:text-white h-full max-h-screen overflow-y-auto border-l border-outline-variant dark:border-sky-glow/25 p-6 flex flex-col gap-4 shadow-2xl animate-page-enter">
        <div className="flex items-center justify-between gap-3 border-b border-outline-variant dark:border-sky-glow/20 pb-4">
          <div className="flex items-center gap-2">
            <Bell className="w-6 h-6 text-primary dark:text-gold" aria-hidden="true" />
            <h2 id="notif-title" className="font-headline text-headline-md text-primary dark:text-white">
              Pusat Pemberitahuan
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setNotificationsOpen(false)}
            aria-label="Tutup pemberitahuan"
            className="min-w-[48px] min-h-[48px] rounded-md border border-outline-variant dark:border-sky-glow/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="min-h-[48px] px-4 py-2 rounded-md border border-outline-variant dark:border-sky-glow/25 text-primary dark:text-sky-glow font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
        >
          <CheckCheck className="w-5 h-5" aria-hidden="true" />
          <span>Tandai Semua Sudah Dibaca</span>
        </button>

        {scopedNotifs.length === 0 ? (
          <p className="cmd-subsurface p-4 text-surface-muted dark:text-slate-200">
            Belum ada pemberitahuan untuk peran Anda saat ini.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {scopedNotifs.map((n) => {
              const Icon =
                n.severity === 'danger' || n.severity === 'warning'
                  ? AlertTriangle
                  : n.severity === 'success'
                    ? CheckCircle2
                    : Info;
              const iconColor =
                n.severity === 'danger'
                  ? 'text-error dark:text-red-400'
                  : n.severity === 'warning'
                    ? 'text-warning dark:text-gold'
                    : n.severity === 'success'
                      ? 'text-success dark:text-emerald-400'
                      : 'text-primary dark:text-sky-glow';

              const safeTarget: PageRoute =
                role === 'pasien' && n.targetRoute === 'ruang-pendamping'
                  ? 'jamin-urus'
                  : n.targetRoute;

              return (
                <li
                  key={n.id}
                  className={`rounded-lg p-4 border transition-colors ${
                    n.read ? 'cmd-subsurface opacity-85' : 'cmd-card-warm'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Icon className={`w-5 h-5 shrink-0 mt-1 ${iconColor}`} aria-hidden="true" />
                    <div className="flex flex-col gap-1 flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-on-surface dark:text-white">
                          {n.title}
                        </span>
                        {!n.read && (
                          <span className="text-[16px] font-semibold text-secondary-dark dark:text-gold shrink-0">
                            Baru
                          </span>
                        )}
                      </div>
                      <p className="text-surface-muted dark:text-slate-200 leading-snug">
                        {n.message}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                        <span className="text-surface-muted dark:text-slate-300 tabular-nums">
                          {formatDateId(n.date)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.patientId && role !== 'pasien') selectActivePatient(n.patientId);
                            if (n.ticketId) selectActiveTicket(n.ticketId);
                            setNotificationsOpen(false);
                            onNavigate(safeTarget);
                          }}
                          className="min-h-[48px] px-3 rounded-md text-primary dark:text-gold font-semibold inline-flex items-center gap-1 cursor-pointer hover:underline"
                        >
                          <span>Buka Kasus</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>,
    document.body
  );
};
