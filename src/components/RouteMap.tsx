import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  PauseCircle,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { RouteEvaluation, RouteId } from '../types';

interface RouteMapProps {
  routes: RouteEvaluation[];
  daysRemaining: number;
  deadlineLabel: string;
  closedDateLabel?: string;
  onSelectRoute: (route: RouteEvaluation) => void;
  selectedRouteId?: RouteId;
}

export const RouteMap: React.FC<RouteMapProps> = ({
  routes,
  daysRemaining,
  deadlineLabel,
  closedDateLabel,
  onSelectRoute,
  selectedRouteId,
}) => {
  const isClosed = Boolean(closedDateLabel);
  const clampedDays = Math.max(0, Math.min(14, daysRemaining));
  const ringRadius = 46;
  const circumference = 2 * Math.PI * ringRadius;
  const progress = isClosed ? 1 : Math.max(0.08, Math.min(1, clampedDays / 14));
  const strokeDashoffset = circumference * (1 - progress);
  const ringColor = isClosed
    ? '#10B981'
    : daysRemaining < 0
      ? '#EF4444'
      : daysRemaining < 3
        ? '#EDB104'
        : '#38BDF8';

  const getRoute = (id: RouteId) => routes.find((r) => r.id === id)!;

  return (
    <div data-demo-id="route-map-section" className="cmd-card p-6 flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-primary text-gold flex items-center justify-center shrink-0">
            <GitBranch className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-headline text-headline-md text-primary dark:text-white">
              Peta Jalur Bercahaya (A – D)
            </h2>
            <p className="text-surface-muted dark:text-slate-200">
              Ketuk setiap jalur untuk melihat alasan ketersediaannya.
            </p>
          </div>
        </div>

        {/* Live Deadline Ring (stops on closed ticket) */}
        <div className="flex items-center gap-4 cmd-subsurface px-4 py-3 shrink-0">
          <svg
            viewBox="0 0 112 112"
            className="w-24 h-24 shrink-0"
            role="img"
            aria-label={
              isClosed
                ? `Tiket selesai pada ${closedDateLabel}`
                : `Sisa waktu ${Math.abs(daysRemaining)} hari`
            }
          >
            <circle
              cx="56"
              cy="56"
              r={ringRadius}
              fill="none"
              stroke="rgba(148,163,184,0.28)"
              strokeWidth="10"
            />
            <circle
              cx="56"
              cy="56"
              r={ringRadius}
              fill="none"
              stroke={ringColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 56 56)"
              className="transition-all duration-500"
            />
            {isClosed ? (
              <>
                <path
                  d="M42 54 L52 64 L72 42"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text
                  x="56"
                  y="80"
                  textAnchor="middle"
                  fill="currentColor"
                  className="text-emerald-600 dark:text-emerald-300 font-semibold"
                  fontSize="11"
                >
                  Selesai
                </text>
              </>
            ) : (
              <>
                <text
                  x="56"
                  y="54"
                  textAnchor="middle"
                  fill="currentColor"
                  className="text-primary dark:text-white font-bold"
                  fontSize="20"
                >
                  {Math.abs(daysRemaining)}
                </text>
                <text
                  x="56"
                  y="72"
                  textAnchor="middle"
                  fill="currentColor"
                  className="text-surface-muted dark:text-slate-300"
                  fontSize="12"
                >
                  {daysRemaining < 0 ? 'hari lewat' : 'hari'}
                </text>
              </>
            )}
          </svg>
          <div>
            <span className="text-surface-muted dark:text-sky-glow block font-medium">
              {isClosed ? 'Status Tiket' : 'Tenggat Tiket'}
            </span>
            <span className="font-headline text-headline-sm text-primary dark:text-white tabular-nums">
              {isClosed ? `Selesai ${closedDateLabel}` : deadlineLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Route cards: 1 col mobile, 2 cols 640–1279px (tablet/laptop), 4 cols >=1280px */}
      <div className="relative">
        <div className="hidden xl:block absolute inset-x-10 top-1/2 -translate-y-1/2 pointer-events-none">
          <svg viewBox="0 0 800 40" className="w-full h-10" aria-hidden="true">
            <line
              x1="40"
              y1="20"
              x2="760"
              y2="20"
              stroke="rgba(56,189,248,0.25)"
              strokeWidth="4"
            />
            <line
              x1="40"
              y1="20"
              x2="760"
              y2="20"
              stroke="#38BDF8"
              strokeWidth="3"
              strokeDasharray="12 10"
              className="animate-flow-fast"
            />
          </svg>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {(['A', 'B', 'C', 'D'] as RouteId[]).map((id) => {
            const route = getRoute(id);
            const selected = selectedRouteId === id;
            const isDanger = id === 'D' && route.active;
            const isPendingCheck = route.statusLabel === 'Perlu diperiksa pendamping';
            const borderStyle = selected
              ? 'border-2 border-gold shadow-[0_0_24px_rgba(237,177,4,0.35)]'
              : isDanger
                ? 'border-2 border-error shadow-[0_0_22px_rgba(220,38,38,0.3)]'
                : isPendingCheck
                  ? 'border-2 border-gold/80'
                  : route.active || route.statusLabel === 'Selesai'
                    ? 'border-2 border-sky-glow/80 shadow-[0_0_20px_rgba(56,189,248,0.22)]'
                    : 'border border-outline-variant dark:border-white/15 opacity-90';

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectRoute(route)}
                className={`text-left rounded-xl p-5 flex flex-col justify-between gap-4 min-h-[180px] cursor-pointer transition-all duration-150 hover:-translate-y-0.5 bg-surface dark:bg-[#07204d] ${borderStyle}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center font-headline text-headline-sm shrink-0 ${
                      isDanger
                        ? 'bg-error text-white'
                        : route.active
                          ? 'bg-gradient-to-br from-gold to-dark-gold text-dark-navy'
                          : 'bg-surface-container dark:bg-blue/30 text-primary dark:text-slate-200'
                    }`}
                  >
                    {id}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold ${
                      isDanger
                        ? 'bg-error-container text-on-error-container'
                        : isPendingCheck
                          ? 'bg-warning-container text-on-warning-container'
                          : route.active || route.statusLabel === 'Selesai'
                            ? 'bg-success-container text-on-success-container'
                            : route.statusLabel === 'Ditolak'
                              ? 'bg-error-container text-on-error-container'
                              : 'bg-surface-container dark:bg-white/10 text-surface-muted dark:text-slate-200'
                    }`}
                  >
                    {isDanger || isPendingCheck ? (
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : route.active || route.statusLabel === 'Selesai' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : route.statusLabel === 'Ditolak' ? (
                      <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <PauseCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{route.statusLabel}</span>
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <h3 className="font-headline text-headline-sm text-primary dark:text-white flex items-center gap-1.5">
                    {route.active && (
                      <ShieldCheck className="w-5 h-5 text-gold shrink-0" aria-hidden="true" />
                    )}
                    <span>{route.title}</span>
                  </h3>
                  <p className="text-surface-muted dark:text-slate-200 leading-snug">
                    {route.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
