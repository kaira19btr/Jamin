import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  ClipboardEdit,
  Download,
  Gavel,
  Lock,
  Phone,
  Search,
  ShieldAlert,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { PageRoute, TicketRecord } from '../types';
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
  inactiveMonthsOrNull,
} from '../utils/dateUtils';
import { downloadTicketPdf } from '../utils/pdfExport';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { maskSmallCount } from '../utils/analytics';

interface RuangPendampingPageProps {
  onNavigate: (route: PageRoute) => void;
}

type TicketFilter =
  | 'semua'
  | 'merah'
  | 'kuning'
  | 'hijau'
  | 'mendekati'
  | 'lewat'
  | 'ditutup';

type TicketSort = 'deadline' | 'name' | 'risk' | 'inactive';

const RISK_ORDER: Record<TicketRecord['group'], number> = {
  merah: 0,
  kuning: 1,
  hijau: 2,
};

export const RuangPendampingPage: React.FC<RuangPendampingPageProps> = ({
  onNavigate,
}) => {
  const {
    visiblePatients,
    visibleTickets,
    activeTicket,
    selectActiveTicket,
    currentDate,
    role,
    assignedCompanion,
    addTicketNote,
    advanceTicketStage,
    requestCoordinatorHelp,
    escalateTicket,
    recordDecision,
    openDetail,
    setEmergencyOpen,
  } = useJamin();

  const [filter, setFilter] = useState<TicketFilter>('semua');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<TicketSort>('deadline');

  // Modals
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [escalateOpen, setEscalateOpen] = useState(false);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [decisionOutcome, setDecisionOutcome] = useState<'disetujui' | 'ditolak'>('disetujui');
  const [decisionNote, setDecisionNote] = useState('');
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const openTicketsCount = visibleTickets.filter((t) => !isTicketClosed(t)).length;
  const overdueCount = visibleTickets.filter(
    (t) => !isTicketClosed(t) && diffDays(currentDate, t.deadline) < 0
  ).length;
  const urgentPatientsCount = visiblePatients.filter(
    (p) => diffDays(currentDate, p.nextVisitDate) < 3
  ).length;

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleTickets
      .filter((t) => {
        const closed = isTicketClosed(t);
        const daysLeft = diffDays(currentDate, t.deadline);
        if (filter === 'merah' && t.group !== 'merah') return false;
        if (filter === 'kuning' && t.group !== 'kuning') return false;
        if (filter === 'hijau' && t.group !== 'hijau') return false;
        if (filter === 'mendekati' && (closed || daysLeft < 0 || daysLeft > 3))
          return false;
        if (filter === 'lewat' && (closed || daysLeft >= 0)) return false;
        if (filter === 'ditutup' && !closed) return false;
        if (
          q &&
          !t.id.toLowerCase().includes(q) &&
          !t.patientNickname.toLowerCase().includes(q) &&
          !t.companion.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Closed tickets ALWAYS last
        const aClosed = isTicketClosed(a) ? 1 : 0;
        const bClosed = isTicketClosed(b) ? 1 : 0;
        if (aClosed !== bClosed) return aClosed - bClosed;

        if (sortBy === 'name') {
          return a.patientNickname.localeCompare(b.patientNickname, 'id');
        }
        if (sortBy === 'risk') return RISK_ORDER[a.group] - RISK_ORDER[b.group];
        if (sortBy === 'inactive') {
          const pa = visiblePatients.find((p) => p.id === a.patientId);
          const pb = visiblePatients.find((p) => p.id === b.patientId);
          const ma = pa
            ? inactiveMonthsOrNull(pa.inactiveSince, currentDate, pa.inactiveUnknown) ?? -1
            : -1;
          const mb = pb
            ? inactiveMonthsOrNull(pb.inactiveSince, currentDate, pb.inactiveUnknown) ?? -1
            : -1;
          return mb - ma;
        }
        return diffDays(currentDate, a.deadline) - diffDays(currentDate, b.deadline);
      });
  }, [visibleTickets, filter, search, sortBy, currentDate, visiblePatients]);

  if (role === 'pasien') {
    return (
      <div className="cmd-card p-8 flex flex-col items-center text-center gap-4">
        <Lock className="w-10 h-10 text-gold" aria-hidden="true" />
        <h1 className="font-headline text-headline-lg text-primary dark:text-white">
          Ruang Pendamping Tidak Tersedia untuk Pasien
        </h1>
        <p className="text-surface-muted dark:text-slate-200 max-w-xl">
          Halaman ini khusus bagi Pendamping Muda dan Koordinator. Anda dapat
          memantau status kasus pribadi Anda di Beranda atau JAMIN URUS.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('beranda')}
          className="min-h-[48px] px-6 py-3 cmd-btn-gold cursor-pointer"
        >
          Kembali ke Beranda
        </button>
      </div>
    );
  }

  const selectedTicket =
    filteredTickets.find((t) => t.id === activeTicket?.id) ??
    filteredTickets[0] ??
    (activeTicket && visibleTickets.some((t) => t.id === activeTicket.id)
      ? activeTicket
      : visibleTickets[0]);

  const selectedPatient = visiblePatients.find(
    (p) => p.id === selectedTicket?.patientId
  );
  const selectedEval =
    selectedPatient && selectedTicket
      ? evaluateRoutes(selectedPatient, currentDate, selectedTicket)
      : null;
  const readiness = getApprovalReadiness(selectedTicket);
  const stage3Done =
    selectedTicket?.currentStage === 'Usulkan' ||
    selectedTicket?.currentStage === 'Selesaikan' ||
    isTicketClosed(selectedTicket);

  const handleSaveNote = () => {
    if (!selectedTicket || !noteDraft.trim()) return;
    addTicketNote(selectedTicket.id, noteDraft);
    setFeedback(`Catatan berhasil disimpan pada tiket ${selectedTicket.id}.`);
    setNoteDraft('');
    setNoteOpen(false);
  };

  const handleConfirmEscalate = () => {
    if (!selectedTicket) return;
    escalateTicket(selectedTicket.id);
    setFeedback(
      `Tiket ${selectedTicket.id} ditandai Kasus Darurat dan Jalur D diaktifkan.`
    );
    setEscalateOpen(false);
  };

  const handleConfirmDecision = () => {
    if (!selectedTicket) return;
    const res = recordDecision(selectedTicket.id, decisionOutcome, decisionNote);
    if (!res.ok) {
      setDecisionError(res.error ?? 'Keputusan belum dapat dicatat.');
      return;
    }
    setFeedback(
      decisionOutcome === 'disetujui'
        ? `Simulasi keputusan: Tiket ${selectedTicket.id} Disetujui. Jalur A Selesai, Jalur B dilanjutkan di JAMIN JAGA, Jalur C tidak diperlukan.`
        : `Simulasi keputusan: Jalur A ditolak. Jalur C (Jaminan lain) aktif otomatis.`
    );
    setDecisionError(null);
    setDecisionNote('');
    setDecisionOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="cmd-card p-6 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="font-semibold text-secondary-dark dark:text-gold capitalize">
              Peran aktif: {role}
              {role === 'pendamping' ? ` (${assignedCompanion})` : ''}
            </span>
            <h1 className="font-display text-display-md text-primary dark:text-white">
              Ruang Pendamping
            </h1>
            <p className="text-surface-muted dark:text-slate-200 max-w-2xl">
              {role === 'pendamping'
                ? `Menampilkan pasien dan tiket yang ditugaskan kepada ${assignedCompanion}. Tiket yang sudah ditutup diletakkan di bagian bawah.`
                : 'Menampilkan seluruh pasien dan tiket lintas wilayah. Tiket yang sudah ditutup diletakkan di bagian bawah.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEmergencyOpen(true)}
            className="min-h-[48px] px-5 py-2.5 rounded-md bg-error text-white font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
          >
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            <span>Panduan Darurat</span>
          </button>
        </div>

        {/* Live KPI Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: role === 'pendamping' ? 'Pasien Dampingan' : 'Total Pasien',
              value: visiblePatients.length,
              display: maskSmallCount(visiblePatients.length),
            },
            {
              label: 'Tiket Aktif',
              value: openTicketsCount,
              display: maskSmallCount(openTicketsCount),
            },
            {
              label: 'Lewat Tenggat',
              value: overdueCount,
              display: maskSmallCount(overdueCount),
            },
            {
              label: 'Kontrol < 3 Hari',
              value: urgentPatientsCount,
              display: maskSmallCount(urgentPatientsCount),
            },
          ].map((item) => (
            <div key={item.label} className="cmd-subsurface p-4">
              <span className="text-surface-muted dark:text-sky-glow block font-medium">
                {item.label}
              </span>
              <span className="font-display text-display-stat text-primary dark:text-white tabular-nums">
                {item.display === '<5' ? '<5' : <AnimatedNumber value={item.value} />}
              </span>
            </div>
          ))}
        </div>
      </section>

      {feedback && (
        <div className="cmd-subsurface p-4 border-2 border-gold flex items-center justify-between gap-3">
          <span className="font-semibold text-primary dark:text-gold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 font-semibold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Search, Filter & Sort Controls */}
      <section className="cmd-card p-5 flex flex-col gap-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1 flex items-center">
            <Search
              className="w-5 h-5 absolute left-3 text-surface-muted dark:text-slate-300 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari tiket atau nama pasien"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor tiket, panggilan pasien, atau pendamping..."
              className="min-h-[48px] w-full pl-10 pr-4 rounded-md border border-outline dark:border-sky-glow/30 bg-surface dark:bg-deep-space text-on-surface dark:text-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-5 h-5 text-sky-glow shrink-0" aria-hidden="true" />
            <select
              aria-label="Urutkan tiket"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as TicketSort)}
              className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 bg-surface dark:bg-deep-space text-on-surface dark:text-white font-medium"
            >
              <option value="deadline">Urut: Tenggat terdekat</option>
              <option value="risk">Urut: Risiko</option>
              <option value="inactive">Urut: Lama nonaktif</option>
              <option value="name">Urut: Nama A–Z</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['semua', 'Semua'],
              ['merah', 'Merah'],
              ['kuning', 'Kuning'],
              ['hijau', 'Hijau'],
              ['mendekati', 'Mendekati tenggat'],
              ['lewat', 'Lewat tenggat'],
              ['ditutup', 'Ditutup'],
            ] as [TicketFilter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={`min-h-[48px] px-4 rounded-lg font-semibold cursor-pointer ${
                filter === id
                  ? 'cmd-btn-gold'
                  : 'cmd-subsurface text-primary dark:text-slate-100 hover:border-gold'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Main Split View: Ticket List + Detail/Action Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 flex flex-col gap-3">
          {filteredTickets.length === 0 ? (
            <div className="cmd-card p-6 text-surface-muted dark:text-slate-200">
              Tidak ada tiket yang cocok dengan pencarian atau filter saat ini.
            </div>
          ) : (
            filteredTickets.map((t) => {
              const selected = selectedTicket?.id === t.id;
              const closed = isTicketClosed(t);
              const daysLeft = diffDays(currentDate, t.deadline);
              const overdue = !closed && daysLeft < 0;
              const pt = visiblePatients.find((p) => p.id === t.patientId);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    selectActiveTicket(t.id);
                    setDecisionError(null);
                  }}
                  className={`cmd-card p-4 text-left flex flex-col gap-2 cursor-pointer transition-all ${
                    selected
                      ? 'border-2 border-gold shadow-[0_0_20px_rgba(237,177,4,0.28)]'
                      : 'hover:border-sky-glow/60'
                  } ${closed ? 'opacity-75' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-semibold text-secondary-dark dark:text-gold block">
                        {t.id} · {t.district}
                      </span>
                      <h2 className="font-headline text-headline-sm text-primary dark:text-white">
                        {t.patientNickname}
                      </h2>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full font-semibold shrink-0 ${
                        t.group === 'merah'
                          ? 'bg-error-container text-on-error-container'
                          : t.group === 'kuning'
                            ? 'bg-warning-container text-on-warning-container'
                            : 'bg-success-container text-on-success-container'
                      }`}
                    >
                      {RISK_GROUP_INFO[t.group].label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-surface-muted dark:text-slate-200">
                    <span>
                      Jaminan:{' '}
                      <strong>
                        {pt ? getInsuranceStatusLabel(pt.status) : '-'}
                      </strong>{' '}
                      · Tiket: <strong>{getTicketStatusLabel(t.status)}</strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-surface-muted dark:text-slate-200">
                      Jalur: <strong>{t.activeRoutes.join(', ') || '-'}</strong> ·{' '}
                      {t.companion}
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        closed
                          ? 'text-success dark:text-emerald-300'
                          : overdue
                            ? 'text-error'
                            : 'text-primary dark:text-sky-glow'
                      }`}
                    >
                      {closed
                        ? t.decision?.decidedAt
                          ? `Selesai ${formatDateId(t.decision.decidedAt)}`
                          : t.status === 'ditutup_disetujui'
                            ? 'Disetujui'
                            : 'Ditolak'
                        : formatDaysCountdownId(daysLeft)}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </section>

        {/* Right Detail Panel */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          {selectedTicket && selectedPatient && selectedEval ? (
            <>
              <div className="cmd-card p-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="font-semibold text-secondary-dark dark:text-gold">
                      Detail Tiket · {selectedTicket.id}
                    </span>
                    <h2 className="font-headline text-headline-lg text-primary dark:text-white">
                      {selectedPatient.nickname}
                    </h2>
                    <p className="text-surface-muted dark:text-slate-200">
                      {selectedPatient.district} · Pendamping:{' '}
                      <strong>{selectedTicket.companion}</strong> · Lama nonaktif:{' '}
                      <strong>{selectedEval.inactiveLabel}</strong> · Tenggat:{' '}
                      <strong className="tabular-nums">
                        {formatDateId(selectedTicket.deadline)}
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTicketPdf(
                        selectedTicket,
                        selectedPatient,
                        selectedEval.routes,
                        currentDate
                      )
                    }
                    className="min-h-[48px] px-4 py-2 rounded-md border border-outline dark:border-sky-glow/40 text-primary dark:text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-5 h-5" aria-hidden="true" />
                    <span>Unduh PDF</span>
                  </button>
                </div>

                {/* Separated Labels: Status Jaminan, Status Tiket, Risiko, Urgensi */}
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1 rounded-full bg-surface-container dark:bg-blue/40 text-primary dark:text-sky-glow font-semibold">
                    Status Jaminan: {getInsuranceStatusLabel(selectedPatient.status)}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-surface-container dark:bg-blue/30 text-primary dark:text-slate-100 font-semibold">
                    Status Tiket: {getTicketStatusLabel(selectedTicket.status)}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-surface-warm dark:bg-amber-950/60 text-on-surface-warm dark:text-gold font-semibold">
                    Risiko {RISK_GROUP_INFO[selectedPatient.group].label}:{' '}
                    {RISK_GROUP_INFO[selectedPatient.group].essayDefinition}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-error-container text-on-error-container font-semibold">
                    Urgensi: {getUrgencyLabel(selectedEval.daysUntilVisit).label}
                  </span>
                </div>

                {/* Evaluated Route Badges */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedEval.routes.map((route) => (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() =>
                        openDetail({
                          title: `Jalur ${route.id} · ${route.title}`,
                          subtitle: selectedPatient.nickname,
                          status: route.statusLabel,
                          statusTone:
                            route.statusLabel === 'Perlu diperiksa pendamping'
                              ? 'warning'
                              : route.active || route.statusLabel === 'Selesai'
                                ? 'success'
                                : 'info',
                          meaning: `${route.description} ${route.reason}`,
                          nextStep: 'Buka JAMIN URUS untuk mengelola jalur ini.',
                          responsible: selectedTicket.companion,
                          deadline: formatDateId(selectedTicket.deadline),
                          history: selectedTicket.activities.slice(-3).map((a) => ({
                            date: formatDateId(a.date),
                            text: `${a.actor}: ${a.description}`,
                          })),
                          actionLabel: 'Buka JAMIN URUS',
                          onAction: () => onNavigate('jamin-urus'),
                        })
                      }
                      className={`cmd-subsurface p-3 text-left flex flex-col gap-0.5 cursor-pointer border ${
                        route.active
                          ? 'border-sky-glow'
                          : 'border-outline-variant/40 dark:border-white/10'
                      }`}
                    >
                      <span className="font-semibold text-primary dark:text-white">
                        Jalur {route.id} ({route.title}) ·{' '}
                        <span className="text-secondary-dark dark:text-gold">
                          {route.statusLabel}
                        </span>
                      </span>
                      <span className="text-surface-muted dark:text-slate-200 leading-snug">
                        {route.reason}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2.5 pt-2 border-t border-outline-variant dark:border-sky-glow/20">
                  <button
                    type="button"
                    onClick={() =>
                      setFeedback(
                        `Simulasi panggilan keluar ke keluarga ${selectedPatient.nickname} dicatat.`
                      )
                    }
                    className="min-h-[48px] px-4 py-2 cmd-btn-gold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Phone className="w-5 h-5" aria-hidden="true" />
                    <span>Telepon</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNoteOpen(true)}
                    className="min-h-[48px] px-4 py-2 rounded-md border border-outline dark:border-sky-glow/40 text-primary dark:text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <ClipboardEdit className="w-5 h-5" aria-hidden="true" />
                    <span>Catat Hasil</span>
                  </button>

                  {!isTicketClosed(selectedTicket) && !stage3Done && (
                    <button
                      type="button"
                      onClick={() => {
                        advanceTicketStage(selectedTicket.id, 'Usulkan');
                        setFeedback(
                          `Tiket ${selectedTicket.id} ditandai selesai Tahap 3 ("Usulkan").`
                        );
                      }}
                      className="min-h-[48px] px-4 py-2 rounded-md border border-gold text-primary dark:text-gold font-semibold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                      <span>Tandai Tahap 3: Usulkan</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      requestCoordinatorHelp(selectedTicket.id);
                      setFeedback(
                        `Permintaan bantuan koordinator untuk ${selectedTicket.id} dikirim.`
                      );
                    }}
                    className="min-h-[48px] px-4 py-2 rounded-md border border-outline dark:border-sky-glow/40 text-primary dark:text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <UserPlus className="w-5 h-5" aria-hidden="true" />
                    <span>Minta Koordinator</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEscalateOpen(true)}
                    className="min-h-[48px] px-4 py-2 rounded-md bg-error text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                    <span>Kasus Darurat</span>
                  </button>
                </div>

                {/* Simulasi Keputusan inside Companion Room (Koordinator ONLY) */}
                <div
                  data-demo-id="decision-section"
                  className="cmd-subsurface p-4 flex flex-col gap-3 border border-gold/50"
                >
                  <span className="font-semibold text-primary dark:text-gold flex items-center gap-2">
                    <Gavel className="w-5 h-5" aria-hidden="true" />
                    <span>Simulasi keputusan (Khusus Koordinator)</span>
                  </span>
                  {selectedTicket.decision ? (
                    <p className="text-on-surface dark:text-slate-100">
                      Sudah diputuskan:{' '}
                      <strong>{selectedTicket.decision.outcome.toUpperCase()}</strong> (
                      {formatDateId(selectedTicket.decision.decidedAt)} ·{' '}
                      {selectedTicket.decision.decidedBy}) —{' '}
                      {selectedTicket.decision.note}
                    </p>
                  ) : role === 'pendamping' ? (
                    <div className="flex flex-col gap-2">
                      <p className="text-surface-muted dark:text-slate-200">
                        Pendamping menyiapkan tiket dan berkas. Hanya{' '}
                        <strong>Koordinator</strong> yang dapat mencatat keputusan.
                      </p>
                      {!readiness.ready && (
                        <ul className="list-disc pl-5 text-secondary-dark dark:text-amber-200 flex flex-col gap-1">
                          {readiness.missing.map((m) => (
                            <li key={m}>{m}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {!readiness.ready && (
                        <div className="cmd-card-warm p-3 flex flex-col gap-1">
                          <span className="font-semibold text-on-surface-warm dark:text-gold">
                            Belum dapat disetujui — lengkapi terlebih dahulu:
                          </span>
                          <ul className="list-disc pl-5 text-on-surface-warm dark:text-amber-100 flex flex-col gap-0.5">
                            {readiness.missing.map((m) => (
                              <li key={m}>{m}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {decisionError && (
                        <p className="font-semibold text-error">{decisionError}</p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={!readiness.ready}
                          onClick={() => {
                            setDecisionOutcome('disetujui');
                            setDecisionError(null);
                            setDecisionOpen(true);
                          }}
                          className="min-h-[48px] px-4 py-2 rounded-md bg-success text-white font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                          <span>Setujui</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDecisionOutcome('ditolak');
                            setDecisionError(null);
                            setDecisionOpen(true);
                          }}
                          className="min-h-[48px] px-4 py-2 rounded-md bg-error text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
                        >
                          <XCircle className="w-5 h-5" aria-hidden="true" />
                          <span>Tolak (Buka Jalur C)</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('jamin-urus')}
                    className="min-h-[48px] px-4 py-2 rounded-md border border-gold text-primary dark:text-gold font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Buka JAMIN URUS</span>
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('jamin-jaga')}
                    className="min-h-[48px] px-4 py-2 rounded-md border border-sky-glow/50 text-primary dark:text-sky-glow font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Buka JAMIN JAGA</span>
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <MessagePanel
                patientId={selectedPatient.id}
                ticketId={selectedTicket.id}
                title={`Pesan ke ${selectedPatient.nickname}`}
              />
            </>
          ) : (
            <div className="cmd-card p-6 text-surface-muted dark:text-slate-200">
              Pilih salah satu tiket di sebelah kiri untuk melihat rincian dan
              melakukan tindakan.
            </div>
          )}

          {/* Batasan Kader Card */}
          <button
            type="button"
            onClick={() =>
              openDetail({
                title: 'Batasan Tugas Pendamping',
                subtitle: 'Pedoman Keamanan Kader JAMIN',
                status: 'Wajib dipatuhi',
                statusTone: 'gold',
                meaning:
                  'Pendamping hanya membantu memahami informasi dan memantau progres tahapan. Tidak boleh meminta uang, NIK, diagnosis, PIN, OTP, atau menjanjikan persetujuan.',
                nextStep: 'Laporkan jika ada pihak yang meminta biaya atau kode rahasia.',
                responsible: 'Seluruh Pendamping Muda & Koordinator',
                deadline: 'Berlaku permanen',
                history: [
                  {
                    date: formatDateId(currentDate),
                    text: 'Prototipe. Seluruh data adalah ilustrasi.',
                  },
                ],
              })
            }
            className="cmd-card-warm p-5 text-left flex items-start gap-3 cursor-pointer hover:border-gold"
          >
            <ShieldAlert
              className="w-6 h-6 text-secondary-dark dark:text-gold shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-headline text-headline-sm text-on-surface-warm dark:text-gold">
                Batasan Kader JAMIN
              </h3>
              <p className="text-on-surface-warm dark:text-amber-100 leading-relaxed">
                Pendamping tidak pernah meminta uang, NIK, diagnosis, foto berkas,
                PIN, atau OTP, serta tidak pernah menyuruh pasien menunda terapi.
              </p>
            </div>
          </button>
        </section>
      </div>

      {/* Catat Hasil Modal */}
      <ConfirmDialog
        open={noteOpen}
        titleId="note-modal-title"
        title="Catat Hasil Pendampingan"
        icon={<ClipboardEdit className="w-6 h-6" aria-hidden="true" />}
        onClose={() => setNoteOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setNoteOpen(false)}
              className="min-h-[48px] px-5 py-2.5 rounded-md border border-outline text-primary font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSaveNote}
              className="min-h-[48px] px-6 py-2.5 cmd-btn-gold cursor-pointer"
            >
              Simpan Catatan
            </button>
          </>
        }
      >
        <p className="text-on-surface">
          Tulis ringkasan singkat hasil koordinasi tanpa NIK, diagnosis, PIN,
          atau OTP.
        </p>
        <textarea
          rows={3}
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          placeholder="Contoh: Keluarga sudah melapor ke kelurahan pagi ini."
          className="rounded-md border border-outline p-3 text-on-surface bg-surface"
        />
      </ConfirmDialog>

      {/* Kasus Darurat Modal */}
      <ConfirmDialog
        open={escalateOpen}
        titleId="escalate-modal-title"
        title="Konfirmasi Eskalasi Kasus Darurat"
        icon={<AlertTriangle className="w-6 h-6" aria-hidden="true" />}
        iconContainerClassName="bg-error text-white"
        onClose={() => setEscalateOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEscalateOpen(false)}
              className="min-h-[48px] px-5 py-2.5 rounded-md border border-outline text-primary font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmEscalate}
              className="min-h-[48px] px-6 py-2.5 rounded-md bg-error text-white font-semibold cursor-pointer"
            >
              Aktifkan Jalur D
            </button>
          </>
        }
      >
        <p className="text-on-surface leading-relaxed">
          Tiket akan ditandai prioritas mendesak dan Jalur D (Darurat) aktif.
          Ingatkan pasien untuk tetap berangkat berobat atau ke IGD / telepon 119
          bila kondisi kritis.
        </p>
      </ConfirmDialog>

      {/* Decision Modal */}
      <ConfirmDialog
        open={decisionOpen}
        titleId="rp-decision-title"
        title={
          decisionOutcome === 'disetujui'
            ? 'Simulasi keputusan: Setujui'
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
              className={`min-h-[48px] px-6 py-2.5 rounded-md text-white font-semibold cursor-pointer ${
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
            ? 'Jalur A menjadi Selesai, Jalur B dilanjutkan di JAMIN JAGA hingga pendamping mengonfirmasi seluruh data selesai, dan Jalur C tidak diperlukan.'
            : 'Jalur A ditutup sebagai ditolak dan Jalur C (Jaminan lain) langsung terbuka otomatis.'}
        </p>
        {decisionError && (
          <p className="font-semibold text-error">{decisionError}</p>
        )}
        <textarea
          rows={3}
          value={decisionNote}
          onChange={(e) => setDecisionNote(e.target.value)}
          placeholder="Catatan singkat (opsional)..."
          className="rounded-md border border-outline p-3 text-on-surface bg-surface"
        />
      </ConfirmDialog>
    </div>
  );
};
