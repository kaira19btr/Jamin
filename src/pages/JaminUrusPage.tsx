import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  Gavel,
  Lock,
  Phone,
  ShieldCheck,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { PageRoute, RouteEvaluation, RouteId } from '../types';
import { RouteMap } from '../components/RouteMap';
import { MessagePanel } from '../components/MessagePanel';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  RISK_GROUP_INFO,
  evaluateRoutes,
  getApprovalReadiness,
  getInsuranceStatusLabel,
  getTicketStatusLabel,
  getUrgencyLabel,
  isTicketClosed,
} from '../utils/caseRules';
import {
  diffDays,
  formatDateId,
  formatDaysCountdownId,
} from '../utils/dateUtils';
import { downloadTicketPdf } from '../utils/pdfExport';

interface JaminUrusPageProps {
  onNavigate: (route: PageRoute) => void;
}

const PROGRESS_STAGES = [
  'Uji kelayakan',
  'Rapikan berkas',
  'Usulkan',
  'Selesaikan',
] as const;

export const JaminUrusPage: React.FC<JaminUrusPageProps> = ({ onNavigate }) => {
  const {
    visiblePatients,
    visibleTickets,
    activePatient,
    activeTicket,
    selectActiveTicket,
    currentDate,
    role,
    toggleChecklistItem,
    advanceTicketStage,
    requestCallPendamping,
    requestCoordinatorHelp,
    recordDecision,
    openDetail,
    setEmergencyOpen,
    easyMode,
  } = useJamin();

  const sortedTickets = useMemo(() => {
    return [...visibleTickets].sort((a, b) => {
      const aClosed = isTicketClosed(a) ? 1 : 0;
      const bClosed = isTicketClosed(b) ? 1 : 0;
      if (aClosed !== bClosed) return aClosed - bClosed;
      return diffDays(currentDate, a.deadline) - diffDays(currentDate, b.deadline);
    });
  }, [visibleTickets, currentDate]);

  const currentTicket =
    (activeTicket && visibleTickets.some((t) => t.id === activeTicket.id)
      ? activeTicket
      : sortedTickets[0]) ?? undefined;

  const currentPatient = useMemo(
    () =>
      visiblePatients.find((p) => p.id === currentTicket?.patientId) ??
      activePatient,
    [visiblePatients, currentTicket, activePatient]
  );

  const evaluation = useMemo(
    () => evaluateRoutes(currentPatient, currentDate, currentTicket),
    [currentPatient, currentDate, currentTicket]
  );

  const readiness = useMemo(
    () => getApprovalReadiness(currentTicket),
    [currentTicket]
  );

  const [selectedRouteId, setSelectedRouteId] = useState<RouteId>('A');
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [decisionOutcome, setDecisionOutcome] = useState<'disetujui' | 'ditolak'>('disetujui');
  const [decisionNote, setDecisionNote] = useState('');
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [callBanner, setCallBanner] = useState(false);
  const [requestBanner, setRequestBanner] = useState(false);

  if (!currentTicket) {
    return (
      <div className="cmd-card p-8 text-center flex flex-col items-center gap-4">
        <h1 className="font-headline text-headline-lg text-primary dark:text-white">
          Belum ada tiket pendampingan
        </h1>
        <p className="text-surface-muted dark:text-slate-200 max-w-xl">
          Laporkan status nonaktif di JAMIN CEK untuk membuat tiket baru secara otomatis
          dan membuka evaluasi jalur A sampai D.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('jamin-cek')}
          className="min-h-[48px] px-6 py-3 cmd-btn-gold cursor-pointer"
        >
          Buka JAMIN CEK
        </button>
      </div>
    );
  }

  const daysRemaining = diffDays(currentDate, currentTicket.deadline);
  const isClosed = isTicketClosed(currentTicket);
  const isOverdue = !isClosed && daysRemaining < 0;
  const urgency = getUrgencyLabel(evaluation.daysUntilVisit);
  const riskInfo = RISK_GROUP_INFO[currentPatient.group];

  const currentStageIndex = PROGRESS_STAGES.indexOf(currentTicket.currentStage);
  const stage3Done =
    currentTicket.currentStage === 'Usulkan' ||
    currentTicket.currentStage === 'Selesaikan' ||
    isClosed;

  const handleSelectRoute = (route: RouteEvaluation) => {
    setSelectedRouteId(route.id);
    openDetail({
      title: `Jalur ${route.id} · ${route.title}`,
      subtitle: `Evaluasi Otomatis untuk ${currentPatient.nickname}`,
      status: route.statusLabel,
      statusTone:
        route.id === 'D' && route.active
          ? 'danger'
          : route.statusLabel === 'Perlu diperiksa pendamping'
            ? 'warning'
            : route.active || route.statusLabel === 'Selesai'
              ? 'success'
              : route.statusLabel === 'Ditolak'
                ? 'danger'
                : 'info',
      meaning: `${route.description} Alasan aturan: ${route.reason}`,
      nextStep:
        route.statusLabel === 'Perlu diperiksa pendamping'
          ? 'Pendamping perlu memeriksa tanggal mulai nonaktif dan riwayat reaktivasi bersama keluarga.'
          : route.active
            ? `Jalankan koordinasi Jalur ${route.id} bersama ${currentTicket.companion} dan lengkapi daftar periksa berkas.`
            : 'Jalur ini tidak aktif saat ini. Pantau jalur lain yang berstatus Aktif.',
      responsible: currentTicket.companion,
      deadline: formatDateId(currentTicket.deadline),
      history: currentTicket.activities.slice(-4).map((a) => ({
        date: formatDateId(a.date),
        text: `${a.actor}: ${a.description}`,
      })),
    });
  };

  const selectedRoute =
    evaluation.routes.find((r) => r.id === selectedRouteId) ?? evaluation.routes[0];

  const handleConfirmDecision = () => {
    const res = recordDecision(currentTicket.id, decisionOutcome, decisionNote);
    if (!res.ok) {
      setDecisionError(res.error ?? 'Keputusan belum dapat dicatat.');
      return;
    }
    setDecisionError(null);
    setDecisionNote('');
    setDecisionOpen(false);
  };

  const handleCall = () => {
    requestCallPendamping(currentTicket.id);
    setCallBanner(true);
  };

  const handleRequestKoordinator = () => {
    requestCoordinatorHelp(currentTicket.id);
    setRequestBanner(true);
  };

  const handleDownloadPdf = () => {
    downloadTicketPdf(currentTicket, currentPatient, evaluation.routes, currentDate);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Safety Banner */}
      <section className="cmd-card-warm p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="w-6 h-6 text-secondary-dark dark:text-gold shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <p className="font-headline text-headline-sm text-on-surface-warm dark:text-gold">
              Jangan menunda terapi. Tetap berangkat sesuai jadwal.
            </p>
            <p className="text-on-surface-warm dark:text-amber-100">
              Jika jadwal berobat kurang dari 3 hari lagi, Jalur D (Darurat) aktif
              mendampingi jalur lainnya.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEmergencyOpen(true)}
          className="min-h-[48px] px-4 py-2 rounded-md bg-error text-white font-semibold shrink-0 cursor-pointer"
        >
          Panduan Darurat
        </button>
      </section>

      {/* Ticket Header + Selector (hidden for Pasien) */}
      <section className="cmd-card p-6 flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-secondary-dark dark:text-gold">
              Langkah 2 · Jalur Pendampingan
            </span>
            <h1 className="font-display text-display-md text-primary dark:text-white">
              Tiket {currentTicket.id} · {currentPatient.nickname}
            </h1>
            <p className="text-surface-muted dark:text-slate-200 leading-relaxed">
              {currentPatient.district} · Pendamping:{' '}
              <strong>{currentTicket.companion}</strong> · Lama nonaktif:{' '}
              <strong>{evaluation.inactiveLabel}</strong>
            </p>
            <p className="text-surface-muted dark:text-slate-300">
              Risiko <strong>{riskInfo.label}</strong>: {riskInfo.essayDefinition}.
            </p>
          </div>

          {role !== 'pasien' && sortedTickets.length > 1 && (
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <label htmlFor="urus-ticket-select" className="sr-only">
                Pilih tiket pendampingan
              </label>
              <select
                id="urus-ticket-select"
                value={currentTicket.id}
                onChange={(e) => {
                  selectActiveTicket(e.target.value);
                  setCallBanner(false);
                  setRequestBanner(false);
                  setDecisionError(null);
                }}
                className="min-h-[48px] rounded-md border border-outline dark:border-sky-glow/30 bg-surface dark:bg-deep-space text-on-surface dark:text-white px-3 font-medium"
              >
                {sortedTickets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id} — {t.patientNickname} ({getTicketStatusLabel(t.status)})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Two Separate Status Labels + Urgency + Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-variant dark:border-sky-glow/20">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-3.5 py-1.5 rounded-full font-semibold ${
                currentPatient.status === 'aktif' || currentPatient.status === 'pulih'
                  ? 'bg-success-container text-on-success-container'
                  : currentPatient.status === 'nonaktif'
                    ? 'bg-error-container text-on-error-container'
                    : 'bg-surface-container dark:bg-blue/40 text-primary dark:text-sky-glow'
              }`}
            >
              Status Jaminan: {getInsuranceStatusLabel(currentPatient.status)}
            </span>

            <span
              className={`px-3.5 py-1.5 rounded-full font-semibold ${
                currentTicket.status === 'ditutup_disetujui'
                  ? 'bg-success-container text-on-success-container'
                  : currentTicket.status === 'ditutup_ditolak'
                    ? 'bg-error-container text-on-error-container'
                    : isOverdue
                      ? 'bg-error text-white'
                      : 'bg-surface-container dark:bg-blue/40 text-primary dark:text-sky-glow'
              }`}
            >
              Status Tiket: {getTicketStatusLabel(currentTicket.status)}
              {isClosed && currentTicket.decision?.decidedAt
                ? ` · Selesai ${formatDateId(currentTicket.decision.decidedAt)}`
                : isOverdue
                  ? ` (${formatDaysCountdownId(daysRemaining)})`
                  : ''}
            </span>

            <span
              className={`px-3.5 py-1.5 rounded-full font-semibold ${
                urgency.tone === 'danger'
                  ? 'bg-error text-white'
                  : urgency.tone === 'warning'
                    ? 'bg-warning-container text-on-warning-container'
                    : 'bg-surface-container dark:bg-blue/40 text-primary dark:text-sky-glow'
              }`}
            >
              Urgensi: {urgency.label}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="min-h-[48px] px-4 py-2 rounded-md border border-outline dark:border-sky-glow/40 text-primary dark:text-white font-semibold inline-flex items-center gap-2 cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
            >
              <Download className="w-5 h-5" aria-hidden="true" />
              <span>Unduh PDF</span>
            </button>
            <button
              type="button"
              onClick={handleCall}
              className="min-h-[48px] px-4 py-2 cmd-btn-gold inline-flex items-center gap-2 cursor-pointer"
            >
              <Phone className="w-5 h-5" aria-hidden="true" />
              <span>Hubungi Pendamping</span>
            </button>
          </div>
        </div>

        {callBanner && (
          <div className="cmd-subsurface p-4 flex items-center gap-2 text-success dark:text-emerald-300 font-semibold">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              Permintaan panggilan ke {currentTicket.companion} sudah tercatat di riwayat tiket.
            </span>
          </div>
        )}

        {requestBanner && (
          <div className="cmd-subsurface p-4 flex items-center gap-2 text-primary dark:text-gold font-semibold">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              Permintaan keputusan telah dikirim ke Koordinator untuk tiket {currentTicket.id}.
            </span>
          </div>
        )}

        {/* Continuation after approval */}
        {currentTicket.status === 'ditutup_disetujui' && (
          <div className="rounded-xl bg-success-container text-on-success-container p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-semibold">
                Simulasi keputusan: Disetujui. Jalur A Selesai, Jalur B Dilanjutkan di JAGA,
                dan Jalur C Tidak diperlukan.
              </p>
              <p>
                Status jaminan {currentPatient.nickname} kini Pulih. Selesaikan 4 tugas
                perbaikan data di JAMIN JAGA hingga dikonfirmasi pendamping.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('jamin-jaga')}
              className="min-h-[48px] px-5 py-2.5 rounded-md bg-primary text-white font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
            >
              <span>Lanjut ke JAMIN JAGA</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Glowing Route Map A–D + Live Deadline Ring */}
      <RouteMap
        routes={evaluation.routes}
        daysRemaining={daysRemaining}
        deadlineLabel={formatDateId(currentTicket.deadline)}
        closedDateLabel={
          isClosed && currentTicket.decision?.decidedAt
            ? formatDateId(currentTicket.decision.decidedAt)
            : undefined
        }
        onSelectRoute={handleSelectRoute}
        selectedRouteId={selectedRouteId}
      />

      {/* Inline explanation for selected route */}
      <section className="cmd-subsurface p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <span className="font-semibold text-primary dark:text-gold block">
            Penjelasan Jalur {selectedRoute.id} ({selectedRoute.title}) —{' '}
            {selectedRoute.statusLabel}
          </span>
          <p className="text-on-surface dark:text-slate-100 leading-relaxed">
            {selectedRoute.reason}
          </p>
        </div>
      </section>

      {/* Progress Tracker + Document Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {!easyMode && (
          <section className="cmd-card p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-headline-md text-primary dark:text-white">
                Tahap Pengerjaan Tiket
              </h2>
              {role !== 'pasien' && !isClosed && !stage3Done && (
                <button
                  type="button"
                  onClick={() => advanceTicketStage(currentTicket.id, 'Usulkan')}
                  className="min-h-[48px] px-4 py-2 cmd-btn-gold cursor-pointer"
                >
                  Tandai Tahap 3: Usulkan
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PROGRESS_STAGES.map((stage, idx) => {
                const allDocsChecked = currentTicket.checklist.every((c) => c.checked);
                const stage3Completed =
                  currentTicket.currentStage === 'Usulkan' && allDocsChecked;
                const done =
                  idx < currentStageIndex ||
                  (idx === 2 && stage3Completed) ||
                  isClosed;
                const active =
                  !done &&
                  !isClosed &&
                  (stage3Completed ? idx === 3 : idx === currentStageIndex);
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() =>
                      openDetail({
                        title: `Tahap ${idx + 1}: ${stage}`,
                        subtitle: `Tiket ${currentTicket.id}`,
                        status: done ? 'Selesai' : active ? 'Berjalan' : 'Berikutnya',
                        statusTone: done ? 'success' : active ? 'gold' : 'info',
                        meaning: `Tahapan "${stage}" memastikan dokumen lengkap dan jalur yang tepat dijalankan sebelum jadwal kontrol.`,
                        nextStep: active
                          ? 'Lengkapi daftar periksa berkas dan tandai Tahap 3 ("Usulkan") sebelum Koordinator mencatat keputusan.'
                          : 'Ikuti urutan tahap bersama Pendamping Muda.',
                        responsible: currentTicket.companion,
                        deadline: formatDateId(currentTicket.deadline),
                        history: currentTicket.activities.slice(-3).map((a) => ({
                          date: formatDateId(a.date),
                          text: `${a.actor}: ${a.description}`,
                        })),
                      })
                    }
                    className={`p-4 rounded-xl text-left flex flex-col gap-1 border-2 cursor-pointer ${
                      active
                        ? 'border-gold bg-surface-warm dark:bg-amber-950/40'
                        : done
                          ? 'border-success/60 bg-success-container/30 dark:bg-emerald-950/30'
                          : 'cmd-subsurface border-transparent'
                    }`}
                  >
                    <span className="font-semibold text-primary dark:text-white">
                      {idx + 1}. {stage}
                    </span>
                    <span className="text-surface-muted dark:text-slate-200">
                      {done ? 'Selesai' : active ? 'Sedang dikerjakan' : 'Menunggu'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Document Checklist (No Upload!) */}
        <section
          data-demo-id="ticket-checklist-section"
          className="cmd-card p-6 flex flex-col gap-4"
        >
          <div className="flex items-center gap-3">
            <FileCheck2
              className="w-6 h-6 text-secondary-dark dark:text-gold"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-headline text-headline-md text-primary dark:text-white">
                Daftar Periksa Berkas (Tanpa Unggah)
              </h2>
              <p className="text-surface-muted dark:text-slate-200">
                Berkas asli tetap Anda pegang di rumah. Centang saja bila sudah siap.
              </p>
            </div>
          </div>

          <ul className="flex flex-col gap-2.5">
            {currentTicket.checklist.map((item) => (
              <li key={item.id}>
                <label className="min-h-[48px] px-4 py-3 cmd-subsurface flex items-center gap-3 cursor-pointer hover:border-gold">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    disabled={isClosed}
                    onChange={() => toggleChecklistItem(currentTicket.id, item.id)}
                    className="w-5 h-5 accent-gold shrink-0"
                  />
                  <span
                    className={`font-medium ${
                      item.checked
                        ? 'line-through opacity-75 text-surface-muted dark:text-slate-300'
                        : 'text-on-surface dark:text-white'
                    }`}
                  >
                    {item.label}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Simulasi Keputusan Card — Role-Gated & Readiness-Guarded */}
      <section
        data-demo-id="decision-section"
        className="cmd-card p-6 flex flex-col gap-4 border-2 border-gold/50"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gold text-dark-navy flex items-center justify-center shrink-0">
              <Gavel className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-headline text-headline-md text-primary dark:text-white">
                Simulasi keputusan
              </h2>
              <p className="text-surface-muted dark:text-slate-200">
                Hanya <strong>Koordinator</strong> yang dapat mencatat keputusan.
                Saat ini berperan sebagai <strong className="capitalize">{role}</strong>.
              </p>
            </div>
          </div>
          {isClosed && (
            <span className="px-4 py-1.5 rounded-full bg-surface-container dark:bg-blue/40 text-primary dark:text-gold font-semibold">
              Sudah diputuskan
            </span>
          )}
        </div>

        {currentTicket.decision ? (
          <div className="cmd-subsurface p-4 flex flex-col gap-1">
            <span className="font-semibold text-primary dark:text-gold">
              Hasil: {currentTicket.decision.outcome.toUpperCase()} ·{' '}
              {formatDateId(currentTicket.decision.decidedAt)} (
              {currentTicket.decision.decidedBy})
            </span>
            <p className="text-on-surface dark:text-slate-100">
              {currentTicket.decision.note}
            </p>
          </div>
        ) : role === 'pasien' ? (
          <div className="cmd-subsurface p-4 flex items-start gap-3">
            <Lock className="w-5 h-5 text-sky-glow shrink-0 mt-1" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <span className="font-semibold text-primary dark:text-white">
                Menunggu hasil keputusan Koordinator
              </span>
              <p className="text-surface-muted dark:text-slate-200">
                Peran Pasien hanya melihat hasil keputusan. Pendamping menyiapkan berkas,
                lalu Koordinator mencatat Simulasi keputusan setelah syarat lengkap.
              </p>
            </div>
          </div>
        ) : role === 'pendamping' ? (
          <div className="flex flex-col gap-3">
            {!readiness.ready && (
              <div className="cmd-card-warm p-4 flex flex-col gap-2">
                <span className="font-semibold text-on-surface-warm dark:text-gold">
                  Syarat sebelum diajukan ke Koordinator:
                </span>
                <ul className="list-disc pl-5 text-on-surface-warm dark:text-amber-100 flex flex-col gap-1">
                  {readiness.missing.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              {!stage3Done && (
                <button
                  type="button"
                  onClick={() => advanceTicketStage(currentTicket.id, 'Usulkan')}
                  className="min-h-[48px] px-5 py-2.5 rounded-md border border-gold text-primary dark:text-gold font-semibold cursor-pointer"
                >
                  Tandai Tahap 3: Usulkan
                </button>
              )}
              <button
                type="button"
                onClick={handleRequestKoordinator}
                className="min-h-[48px] px-5 py-2.5 cmd-btn-gold inline-flex items-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-5 h-5" aria-hidden="true" />
                <span>Minta Keputusan Koordinator</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {!readiness.ready && (
              <div className="cmd-card-warm p-4 flex flex-col gap-2">
                <span className="font-semibold text-on-surface-warm dark:text-gold">
                  Tombol Setujui belum aktif karena hal berikut belum lengkap:
                </span>
                <ul className="list-disc pl-5 text-on-surface-warm dark:text-amber-100 flex flex-col gap-1">
                  {readiness.missing.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
            {decisionError && (
              <p className="font-semibold text-error">{decisionError}</p>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!readiness.ready}
                onClick={() => {
                  setDecisionOutcome('disetujui');
                  setDecisionError(null);
                  setDecisionOpen(true);
                }}
                className="min-h-[48px] px-5 py-2.5 rounded-md bg-success text-white font-semibold inline-flex items-center gap-2 cursor-pointer hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span>Setujui (Simulasi keputusan)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDecisionOutcome('ditolak');
                  setDecisionError(null);
                  setDecisionOpen(true);
                }}
                className="min-h-[48px] px-5 py-2.5 rounded-md bg-error text-white font-semibold inline-flex items-center gap-2 cursor-pointer hover:brightness-110"
              >
                <XCircle className="w-5 h-5" aria-hidden="true" />
                <span>Tolak Jalur A &amp; Buka Jalur C</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Messages Synced Across Roles */}
      <MessagePanel
        patientId={currentPatient.id}
        ticketId={currentTicket.id}
        title={`Pesan Tiket ${currentTicket.id} (${currentPatient.nickname} & ${currentTicket.companion})`}
      />

      {/* Activity Timeline */}
      {!easyMode && (
        <section className="cmd-card p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-primary dark:text-white flex items-center gap-2">
            <Clock className="w-6 h-6 text-sky-glow" aria-hidden="true" />
            <span>Riwayat Aktivitas Tiket</span>
          </h2>
          <ul className="flex flex-col gap-3">
            {currentTicket.activities.map((act) => (
              <li key={act.id} className="cmd-subsurface p-4 flex items-start gap-3">
                <ShieldCheck
                  className={`w-5 h-5 shrink-0 mt-1 ${
                    act.status === 'done'
                      ? 'text-success dark:text-emerald-400'
                      : act.status === 'warning'
                        ? 'text-secondary-dark dark:text-gold'
                        : 'text-primary dark:text-sky-glow'
                  }`}
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold text-primary dark:text-gold tabular-nums">
                    {formatDateId(act.date)} · {act.actor}
                  </span>
                  <p className="text-on-surface dark:text-slate-100">{act.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Decision Confirmation Modal */}
      <ConfirmDialog
        open={decisionOpen}
        titleId="decision-modal-title"
        title={
          decisionOutcome === 'disetujui'
            ? 'Simulasi keputusan: Setujui Tiket'
            : 'Simulasi keputusan: Tolak Jalur A'
        }
        icon={<Gavel className="w-6 h-6" aria-hidden="true" />}
        iconContainerClassName={
          decisionOutcome === 'disetujui' ? 'bg-success text-white' : 'bg-error text-white'
        }
        onClose={() => setDecisionOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDecisionOpen(false)}
              className="min-h-[48px] px-5 py-2.5 rounded-md border border-outline text-primary font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmDecision}
              className={`min-h-[48px] px-6 py-2.5 rounded-md font-semibold text-white cursor-pointer ${
                decisionOutcome === 'disetujui' ? 'bg-success' : 'bg-error'
              }`}
            >
              Catat Keputusan
            </button>
          </>
        }
      >
        <p className="text-on-surface leading-relaxed">
          {decisionOutcome === 'disetujui'
            ? `Tiket ${currentTicket.id} akan ditutup sebagai Disetujui (Simulasi keputusan). Jalur A menjadi Selesai, Jalur B dilanjutkan di JAMIN JAGA, dan Jalur C tidak diperlukan.`
            : `Jalur A untuk ${currentTicket.id} akan dicatat Ditolak (Simulasi keputusan). Jalur C (Jaminan lain) akan langsung terbuka otomatis.`}
        </p>
        {decisionError && (
          <p className="font-semibold text-error">{decisionError}</p>
        )}
        <div className="flex flex-col gap-1">
          <label htmlFor="decision-note" className="font-semibold text-primary">
            Catatan singkat (opsional)
          </label>
          <textarea
            id="decision-note"
            rows={3}
            value={decisionNote}
            onChange={(e) => setDecisionNote(e.target.value)}
            placeholder="Tulis ringkasan singkat tanpa data sensitif..."
            className="rounded-md border border-outline p-3 text-on-surface bg-surface"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
};
