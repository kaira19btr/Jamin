import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  HelpCircle,
  History,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import {
  AlarmSchedule,
  CekResult,
  NonaktifReportDetails,
  PageRoute,
  ReactivationHistory,
} from '../types';
import { RadarScanner } from '../components/RadarScanner';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  RISK_GROUP_INFO,
  evaluateRoutes,
  getInsuranceStatusLabel,
  getTicketStatusLabel,
  getUrgencyLabel,
} from '../utils/caseRules';
import {
  diffDays,
  formatDateId,
  formatDaysCountdownId,
} from '../utils/dateUtils';

interface JaminCekPageProps {
  onNavigate: (route: PageRoute) => void;
}

const CHECK_STEPS = [
  {
    step: '1',
    title: 'Buka kanal resmi',
    desc: 'Gunakan aplikasi Mobile JKN, layanan PANDAWA, atau telepon 165 secara mandiri di ponsel Anda.',
    meaning: 'JAMIN tidak terhubung ke sistem BPJS Kesehatan atau pemerintah. Pemeriksaan tetap dilakukan mandiri di kanal resmi.',
    nextStep: 'Lihat status kepesertaan Anda: apakah tertulis Aktif atau Nonaktif.',
  },
  {
    step: '2',
    title: 'Lihat status kepesertaan',
    desc: 'Cukup perhatikan status aktif atau nonaktif tanpa perlu membagikan nomor kartu atau kode rahasia.',
    meaning: 'Status aktif berarti jaminan siap dipakai. Status nonaktif berarti perlu pendampingan segera.',
    nextStep: 'Kembali ke halaman ini dan pilih salah satu tombol hasil di bawah.',
  },
  {
    step: '3',
    title: 'Laporkan hasil di JAMIN',
    desc: 'Jika nonaktif, aplikasi menanyakan tanggal mulai nonaktif dan riwayat reaktivasi sebelum membuka tiket.',
    meaning: 'Informasi ini membantu menentukan jalur yang tepat tanpa pernah mengasumsikan 0 bulan.',
    nextStep: 'Pilih tombol Status aktif, Status nonaktif, atau Belum bisa cek.',
  },
];

const RISK_CARDS = [
  {
    id: 'merah' as const,
    colorClass: 'border-l-8 border-l-error',
    badgeClass: 'bg-error-container text-on-error-container',
  },
  {
    id: 'kuning' as const,
    colorClass: 'border-l-8 border-l-gold',
    badgeClass: 'bg-warning-container text-on-warning-container',
  },
  {
    id: 'hijau' as const,
    colorClass: 'border-l-8 border-l-success',
    badgeClass: 'bg-success-container text-on-success-container',
  },
];

export const JaminCekPage: React.FC<JaminCekPageProps> = ({ onNavigate }) => {
  const {
    role,
    visiblePatients,
    activePatient,
    selectActivePatient,
    activeTicket,
    currentDate,
    alarms,
    addAlarm,
    updateAlarm,
    deleteAlarm,
    snoozeAlarm,
    reportCekResult,
    openDetail,
    easyMode,
  } = useJamin();

  const [scanning, setScanning] = useState(false);
  const [lastReported, setLastReported] = useState<{
    result: CekResult;
    ticketId?: string;
    message: string;
  } | null>(null);

  // Mandatory pre-questions modal when reporting Status Nonaktif
  const [nonaktifModalOpen, setNonaktifModalOpen] = useState(false);
  const [inactiveDateInput, setInactiveDateInput] = useState(
    activePatient.inactiveSince ?? '2027-03-01'
  );
  const [inactiveUnknown, setInactiveUnknown] = useState(false);
  const [reactivationHistory, setReactivationHistory] =
    useState<ReactivationHistory>(activePatient.everReactivated ? 'pernah' : 'belum');

  // Alarm modal state
  const [alarmModalOpen, setAlarmModalOpen] = useState(false);
  const [editingAlarm, setEditingAlarm] = useState<AlarmSchedule | null>(null);
  const [alarmTitle, setAlarmTitle] = useState('');
  const [alarmDate, setAlarmDate] = useState(activePatient.nextVisitDate);
  const [alarmTime, setAlarmTime] = useState('08.00');
  const [alarmDaysBefore, setAlarmDaysBefore] = useState(3);
  const [alarmRecurrence, setAlarmRecurrence] = useState<
    AlarmSchedule['recurrence']
  >(activePatient.group === 'merah' ? 'dua_kali_seminggu' : 'bulanan');

  const patientAlarms = useMemo(
    () => alarms.filter((a) => a.patientId === activePatient.id),
    [alarms, activePatient.id]
  );

  const evaluation = evaluateRoutes(activePatient, currentDate, activeTicket);
  const insuranceLabel = getInsuranceStatusLabel(activePatient.status);
  const ticketLabel = getTicketStatusLabel(activeTicket?.status);
  const urgency = getUrgencyLabel(evaluation.daysUntilVisit);
  const riskInfo = RISK_GROUP_INFO[activePatient.group];

  const executeReport = (
    result: CekResult,
    nonaktifDetails?: NonaktifReportDetails
  ) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setScanning(true);
    const delay = prefersReduced ? 50 : 950;

    window.setTimeout(() => {
      const ticket = reportCekResult(activePatient.id, result, nonaktifDetails);
      setScanning(false);
      if (result === 'aktif') {
        setLastReported({
          result,
          message: `Status Jaminan ${activePatient.nickname} tercatat Aktif. Pengingat jadwal berikutnya tetap berjalan.`,
        });
      } else if (result === 'nonaktif') {
        const checkMsg =
          nonaktifDetails?.inactiveUnknown ||
          nonaktifDetails?.reactivationHistory === 'tidak_tahu'
            ? 'Jalur ditandai "Perlu diperiksa pendamping" (tidak dianggap 0 bulan).'
            : ticket
              ? `Jalur aktif: ${ticket.activeRoutes.join(', ')}.`
              : '';
        setLastReported({
          result,
          ticketId: ticket?.id,
          message: ticket
            ? `Tiket ${ticket.id} dibuat/diperbarui untuk ${activePatient.nickname}. ${checkMsg}`
            : `Status Nonaktif tercatat untuk ${activePatient.nickname}.`,
        });
      } else {
        setLastReported({
          result,
          message: `${activePatient.nickname} ditandai Belum Bisa Cek. Pendamping ${activePatient.companion} diminta membantu memandu lewat telepon.`,
        });
      }
    }, delay);
  };

  const handleClickNonaktif = () => {
    setInactiveDateInput(activePatient.inactiveSince ?? '2027-03-01');
    setInactiveUnknown(Boolean(activePatient.inactiveUnknown));
    setReactivationHistory(
      activePatient.reactivationHistory ??
        (activePatient.everReactivated ? 'pernah' : 'belum')
    );
    setNonaktifModalOpen(true);
  };

  const handleSubmitNonaktif = () => {
    setNonaktifModalOpen(false);
    executeReport('nonaktif', {
      inactiveSince: inactiveUnknown ? undefined : inactiveDateInput,
      inactiveUnknown,
      reactivationHistory,
    });
  };

  const openAddAlarm = () => {
    setEditingAlarm(null);
    setAlarmTitle(
      activePatient.group === 'merah'
        ? `Terapi rutin ${activePatient.nickname}`
        : `Kontrol berkala ${activePatient.nickname}`
    );
    setAlarmDate(activePatient.nextVisitDate);
    setAlarmTime(activePatient.nextVisitTime);
    setAlarmDaysBefore(3);
    setAlarmRecurrence(
      activePatient.group === 'merah' ? 'dua_kali_seminggu' : 'bulanan'
    );
    setAlarmModalOpen(true);
  };

  const openEditAlarm = (alm: AlarmSchedule) => {
    setEditingAlarm(alm);
    setAlarmTitle(alm.title);
    setAlarmDate(alm.visitDate);
    setAlarmTime(alm.visitTime);
    setAlarmDaysBefore(alm.reminderDaysBefore);
    setAlarmRecurrence(alm.recurrence ?? 'bulanan');
    setAlarmModalOpen(true);
  };

  const handleSaveAlarm = () => {
    if (!alarmTitle.trim() || !alarmDate) return;
    if (editingAlarm) {
      updateAlarm({
        ...editingAlarm,
        title: alarmTitle.trim(),
        visitDate: alarmDate,
        visitTime: alarmTime.trim() || '08.00',
        reminderDaysBefore: Number(alarmDaysBefore) || 3,
        recurrence: alarmRecurrence,
      });
    } else {
      addAlarm({
        patientId: activePatient.id,
        title: alarmTitle.trim(),
        visitDate: alarmDate,
        visitTime: alarmTime.trim() || '08.00',
        enabled: true,
        reminderDaysBefore: Number(alarmDaysBefore) || 3,
        recurrence: alarmRecurrence,
      });
    }
    setAlarmModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="cmd-card p-6 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="font-semibold text-secondary-dark dark:text-gold">
              Langkah 1 · Pemeriksaan Mandiri
            </span>
            <h1 className="font-display text-display-md text-primary dark:text-white">
              JAMIN CEK
            </h1>
            <p className="text-surface-muted dark:text-slate-200 max-w-2xl">
              Periksa status jaminan secara mandiri sebelum hari kontrol, kelola
              Alarm Berobat berulang, dan laporkan hasilnya tanpa data sensitif.
            </p>
          </div>

          {/* Patient selector ONLY for Pendamping/Koordinator (never Pasien!) */}
          {role !== 'pasien' && (
            <div className="cmd-subsurface p-3 min-w-[240px] flex flex-col gap-1.5">
              <label
                htmlFor="cek-patient-select"
                className="font-semibold text-primary dark:text-sky-glow flex items-center gap-2"
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>Pilih Kasus ({visiblePatients.length})</span>
              </label>
              <select
                id="cek-patient-select"
                value={activePatient.id}
                onChange={(e) => {
                  selectActivePatient(e.target.value);
                  setLastReported(null);
                }}
                className="min-h-[48px] rounded-md border border-outline dark:border-sky-glow/30 bg-surface dark:bg-deep-space text-on-surface dark:text-white px-3 font-medium"
              >
                {visiblePatients.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.caseCode} — {pt.nickname} ({getInsuranceStatusLabel(pt.status)})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Separated Status Labels & Urgency */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="cmd-subsurface p-4">
            <span className="text-surface-muted dark:text-slate-300 block">
              Status Jaminan
            </span>
            <span className="font-headline text-headline-sm text-primary dark:text-white">
              {insuranceLabel}
            </span>
          </div>

          <div className="cmd-subsurface p-4">
            <span className="text-surface-muted dark:text-slate-300 block">
              Status Tiket
            </span>
            <span className="font-headline text-headline-sm text-primary dark:text-sky-glow">
              {ticketLabel}
            </span>
          </div>

          <div className="cmd-subsurface p-4">
            <span className="text-surface-muted dark:text-slate-300 block">
              Lama Nonaktif
            </span>
            <span className="font-headline text-headline-sm text-primary dark:text-gold tabular-nums">
              {evaluation.inactiveLabel}
            </span>
          </div>

          <div className="cmd-subsurface p-4">
            <span className="text-surface-muted dark:text-slate-300 block">
              Risiko &amp; Urgensi
            </span>
            <span className="font-semibold text-primary dark:text-white block">
              {riskInfo.label} · {urgency.label}
            </span>
          </div>
        </div>
      </section>

      {/* Alarm Berobat CRUD Section (target for Mode Presentasi) */}
      <section data-demo-id="alarm-section" className="cmd-card p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary text-gold flex items-center justify-center shrink-0">
              <Bell className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-headline text-headline-md text-primary dark:text-white">
                Alarm Berobat · {activePatient.nickname}
              </h2>
              <p className="text-surface-muted dark:text-slate-200">
                Jadwal berulang: {riskInfo.recurrenceLabel} (kelompok {riskInfo.label}).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAddAlarm}
            className="min-h-[48px] px-5 py-2.5 cmd-btn-gold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>Tambah Alarm</span>
          </button>
        </div>

        {patientAlarms.length === 0 ? (
          <div className="cmd-subsurface p-5 text-surface-muted dark:text-slate-200">
            Belum ada alarm khusus. Ketuk <strong>Tambah Alarm</strong> agar
            pengingat berulang otomatis aktif.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {patientAlarms.map((alm) => {
              const daysLeft = diffDays(currentDate, alm.visitDate);
              const urgent = daysLeft < 3;
              return (
                <div
                  key={alm.id}
                  className={`cmd-subsurface p-5 flex flex-col gap-4 border-2 ${
                    urgent ? 'border-gold' : 'border-outline-variant dark:border-sky-glow/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      openDetail({
                        title: alm.title,
                        subtitle: `Alarm Berobat · ${activePatient.nickname}`,
                        status: alm.enabled ? 'Aktif' : 'Nonaktif sementara',
                        statusTone: urgent ? 'danger' : alm.enabled ? 'success' : 'info',
                        meaning: `Pengingat muncul ${alm.reminderDaysBefore} hari sebelum jadwal. Perulangan: ${
                          alm.recurrence === 'dua_kali_seminggu'
                            ? '2 kali seminggu'
                            : alm.recurrence === 'bulanan'
                              ? 'Bulanan'
                              : 'Sekali'
                        }.`,
                        nextStep: urgent
                          ? 'Jadwal sudah dekat! Tetap berangkat dan cek status di bawah.'
                          : 'Biarkan alarm aktif agar Mesin Waktu memicu pengingat otomatis.',
                        responsible: `Pasien & ${activePatient.companion}`,
                        deadline: `${formatDateId(alm.visitDate)} pukul ${alm.visitTime}`,
                        history: [
                          { date: formatDateId(alm.visitDate), text: 'Jadwal terapi tetap (tidak berubah saat pengingat ditunda).' },
                          ...(alm.snoozedUntil
                            ? [
                                {
                                  date: formatDateId(alm.snoozedUntil),
                                  text: `Diingatkan lagi ${formatDateId(alm.snoozedUntil)}.`,
                                },
                              ]
                            : []),
                        ],
                      })
                    }
                    className="text-left flex flex-col gap-1.5 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-headline text-headline-sm text-primary dark:text-white">
                        {alm.title}
                      </h3>
                      <span
                        className={`px-3 py-1 rounded-full font-semibold shrink-0 tabular-nums ${
                          urgent
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-surface-container dark:bg-blue/40 text-primary dark:text-sky-glow'
                        }`}
                      >
                        {formatDaysCountdownId(daysLeft)}
                      </span>
                    </div>
                    <p className="text-surface-muted dark:text-slate-200 inline-flex items-center gap-2 tabular-nums">
                      <CalendarClock className="w-4 h-4 text-gold shrink-0" aria-hidden="true" />
                      <span>
                        {formatDateId(alm.visitDate)} · Pukul {alm.visitTime} WIB
                      </span>
                    </p>
                    <p className="text-surface-muted dark:text-slate-300 inline-flex items-center gap-2">
                      <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {alm.snoozedUntil
                          ? `Diingatkan lagi ${formatDateId(alm.snoozedUntil)}`
                          : `Ingatkan ${alm.reminderDaysBefore} hari sebelumnya`}
                      </span>
                    </p>
                  </button>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => updateAlarm({ ...alm, enabled: !alm.enabled })}
                      className={`min-h-[48px] px-3 rounded-md font-semibold cursor-pointer ${
                        alm.enabled
                          ? 'bg-success-container text-on-success-container'
                          : 'border border-outline dark:border-sky-glow/30 text-primary dark:text-slate-200'
                      }`}
                    >
                      {alm.enabled ? 'Alarm Aktif' : 'Aktifkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => snoozeAlarm(alm.id, 1)}
                      className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 text-primary dark:text-white font-semibold cursor-pointer"
                    >
                      Tunda 1 hari
                    </button>
                    <button
                      type="button"
                      onClick={() => snoozeAlarm(alm.id, 3)}
                      className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 text-primary dark:text-white font-semibold cursor-pointer"
                    >
                      Tunda 3 hari
                    </button>
                    <button
                      type="button"
                      aria-label={`Ubah alarm ${alm.title}`}
                      onClick={() => openEditAlarm(alm)}
                      className="min-h-[48px] min-w-[48px] rounded-md border border-outline dark:border-sky-glow/30 text-primary dark:text-sky-glow inline-flex items-center justify-center cursor-pointer"
                    >
                      <Edit3 className="w-5 h-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus alarm ${alm.title}`}
                      onClick={() => deleteAlarm(alm.id)}
                      className="min-h-[48px] min-w-[48px] rounded-md border border-error/50 text-error inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Visit History (automatically populated by Mesin Waktu recurring appointments) */}
        {activePatient.visitHistory.length > 0 && (
          <div className="pt-3 border-t border-outline-variant dark:border-sky-glow/20 flex flex-col gap-2">
            <h3 className="font-semibold text-primary dark:text-sky-glow flex items-center gap-2">
              <History className="w-5 h-5" aria-hidden="true" />
              <span>Riwayat Kunjungan Sebelumnya</span>
            </h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {activePatient.visitHistory.slice(0, 4).map((vh) => (
                <li key={vh.id} className="cmd-subsurface px-3.5 py-2.5 flex flex-col gap-0.5">
                  <span className="font-semibold text-primary dark:text-white tabular-nums">
                    {formatDateId(vh.date)} · {vh.time} WIB
                  </span>
                  <span className="text-surface-muted dark:text-slate-300">{vh.note}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Main Action: Apa hasilnya? + RadarScanner */}
      <section data-demo-id="cek-report-section" className="cmd-card p-6 flex flex-col gap-5">
        <div>
          <h2 className="font-headline text-headline-lg text-primary dark:text-white">
            Apa hasil pemeriksaan status {activePatient.nickname}?
          </h2>
          <p className="text-surface-muted dark:text-slate-200">
            Bila memilih <strong>Status nonaktif</strong>, kami akan menanyakan
            tanggal mulai nonaktif (boleh &ldquo;Tidak tahu&rdquo;) dan riwayat
            reaktivasi terlebih dahulu.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            disabled={scanning}
            onClick={() => executeReport('aktif')}
            className="min-h-[68px] p-5 rounded-xl border-2 border-success bg-success-container text-on-success-container font-headline text-headline-sm flex items-center justify-center gap-2 cursor-pointer hover:brightness-95 disabled:opacity-60"
          >
            <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>Status aktif</span>
          </button>

          <button
            type="button"
            disabled={scanning}
            onClick={handleClickNonaktif}
            className="min-h-[68px] p-5 rounded-xl cmd-btn-gold font-headline text-headline-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <AlertTriangle className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>Status nonaktif</span>
          </button>

          <button
            type="button"
            disabled={scanning}
            onClick={() => executeReport('belum')}
            className="min-h-[68px] p-5 rounded-xl border-2 border-outline dark:border-sky-glow/40 bg-surface-container dark:bg-blue/30 text-primary dark:text-white font-headline text-headline-sm flex items-center justify-center gap-2 cursor-pointer hover:brightness-95 disabled:opacity-60"
          >
            <HelpCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>Belum bisa cek</span>
          </button>
        </div>

        {(scanning || lastReported) && (
          <div className="flex flex-col gap-3">
            <RadarScanner
              scanning={scanning}
              label={
                scanning
                  ? `Menghubungkan laporan ${activePatient.nickname} ke sistem...`
                  : lastReported?.message ?? ''
              }
            />
            {!scanning && lastReported && (
              <div className="flex flex-wrap gap-3">
                {lastReported.result === 'nonaktif' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onNavigate('jamin-urus')}
                      className="min-h-[48px] px-5 py-2.5 cmd-btn-gold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>Buka JAMIN URUS</span>
                      <ArrowRight className="w-5 h-5" aria-hidden="true" />
                    </button>
                    {role !== 'pasien' && (
                      <button
                        type="button"
                        onClick={() => onNavigate('ruang-pendamping')}
                        className="min-h-[48px] px-5 py-2.5 rounded-md border border-outline dark:border-sky-glow/40 text-primary dark:text-white font-semibold cursor-pointer"
                      >
                        Lihat di Ruang Pendamping
                      </button>
                    )}
                  </>
                )}
                {lastReported.result === 'aktif' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('jamin-jaga')}
                    className="min-h-[48px] px-5 py-2.5 cmd-btn-gold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Lanjut ke JAMIN JAGA</span>
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                )}
                {lastReported.result === 'belum' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('bantuan')}
                    className="min-h-[48px] px-5 py-2.5 cmd-btn-gold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Buka Panduan Bantuan</span>
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {!easyMode && (
        <>
          <section className="flex flex-col gap-4">
            <h2 className="font-headline text-headline-lg text-primary dark:text-white">
              3 Langkah Cek Mandiri yang Aman
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {CHECK_STEPS.map((st) => (
                <button
                  key={st.step}
                  type="button"
                  onClick={() =>
                    openDetail({
                      title: `Langkah ${st.step}: ${st.title}`,
                      subtitle: 'Panduan Cek Mandiri',
                      status: 'Aman & gratis',
                      statusTone: 'success',
                      meaning: st.meaning,
                      nextStep: st.nextStep,
                      responsible: 'Pasien atau keluarga',
                      deadline: '3 hari sebelum jadwal berobat',
                      history: [{ date: formatDateId(currentDate), text: 'Tidak memerlukan unggah foto dokumen atau OTP.' }],
                    })
                  }
                  className="cmd-card p-5 text-left flex flex-col gap-2 cursor-pointer hover:border-gold transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-primary text-gold font-headline text-headline-sm flex items-center justify-center">
                    {st.step}
                  </span>
                  <h3 className="font-headline text-headline-sm text-primary dark:text-white">
                    {st.title}
                  </h3>
                  <p className="text-surface-muted dark:text-slate-200 leading-relaxed">
                    {st.desc}
                  </p>
                </button>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="font-headline text-headline-lg text-primary dark:text-white">
              Arti Kelompok Risiko (Terpisah dari Urgensi)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {RISK_CARDS.map((card) => {
                const info = RISK_GROUP_INFO[card.id];
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() =>
                      openDetail({
                        title: `Kelompok ${info.label}`,
                        subtitle: 'Definisi Kelompok Risiko',
                        status: info.label,
                        statusTone:
                          card.id === 'merah' ? 'danger' : card.id === 'kuning' ? 'warning' : 'success',
                        meaning: `${info.essayDefinition}. Jadwal berulang: ${info.recurrenceLabel}. Urgensi ditampilkan terpisah berdasarkan sisa hari menuju terapi.`,
                        nextStep: 'Pastikan Alarm Berobat aktif sesuai frekuensi kunjungan.',
                        responsible: 'Pendamping Muda & Koordinator',
                        deadline: 'Evaluasi setiap hari',
                        history: [{ date: formatDateId(currentDate), text: 'Sesuai pedoman kelompok risiko JAMIN.' }],
                      })
                    }
                    className={`cmd-card p-5 text-left flex flex-col gap-2 cursor-pointer hover:border-gold ${card.colorClass}`}
                  >
                    <span className={`inline-flex self-start px-3 py-1 rounded-full font-semibold ${card.badgeClass}`}>
                      Kelompok {info.label}
                    </span>
                    <p className="font-semibold text-primary dark:text-white">
                      {info.essayDefinition}
                    </p>
                    <p className="text-surface-muted dark:text-slate-200">
                      Jadwal berulang: {info.recurrenceLabel}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      <div className="cmd-card-warm p-4 flex items-center gap-3">
        <ShieldAlert className="w-6 h-6 text-secondary-dark dark:text-gold shrink-0" aria-hidden="true" />
        <p className="text-on-surface-warm dark:text-amber-100 font-medium">
          JAMIN tidak meminta NIK, diagnosis, PIN, OTP, foto dokumen, atau uang.
          Tetap berangkat berobat sesuai jadwal dokter.
        </p>
      </div>

      {/* Mandatory Pre-Questions Modal when reporting Status Nonaktif */}
      <ConfirmDialog
        open={nonaktifModalOpen}
        titleId="nonaktif-precheck-title"
        title="Lengkapi Informasi Status Nonaktif"
        icon={<AlertTriangle className="w-6 h-6" aria-hidden="true" />}
        iconContainerClassName="bg-gold text-dark-navy"
        onClose={() => setNonaktifModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setNonaktifModalOpen(false)}
              className="min-h-[48px] px-5 py-2.5 rounded-md border border-outline text-primary font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSubmitNonaktif}
              className="min-h-[48px] px-6 py-2.5 cmd-btn-gold cursor-pointer"
            >
              Kirim Laporan Nonaktif
            </button>
          </>
        }
      >
        <p className="text-surface-muted leading-relaxed">
          Informasi ini membantu menentukan jalur yang sesuai. Jika Anda tidak
          tahu tanggalnya, aplikasi tidak menganggap 0 bulan dan akan menandai
          jalur <strong>&ldquo;Perlu diperiksa pendamping&rdquo;</strong>.
        </p>

        <div className="flex flex-col gap-2">
          <label htmlFor="inactive-date-input" className="font-semibold text-primary">
            1. Kapan status mulai nonaktif?
          </label>
          <input
            id="inactive-date-input"
            type="date"
            disabled={inactiveUnknown}
            value={inactiveDateInput}
            onChange={(e) => setInactiveDateInput(e.target.value)}
            className="min-h-[48px] px-3 rounded-md border border-outline bg-surface text-on-surface disabled:opacity-50"
          />
          <label className="min-h-[48px] px-3 rounded-md border border-outline-variant bg-surface-container flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={inactiveUnknown}
              onChange={(e) => setInactiveUnknown(e.target.checked)}
              className="w-5 h-5 accent-gold shrink-0"
            />
            <span className="font-medium text-on-surface">
              Tidak tahu tanggal mulai nonaktif
            </span>
          </label>
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-semibold text-primary">
            2. Apakah sebelumnya pernah melakukan reaktivasi?
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                ['belum', 'Belum pernah'],
                ['pernah', 'Sudah pernah'],
                ['tidak_tahu', 'Tidak tahu'],
              ] as [ReactivationHistory, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                aria-pressed={reactivationHistory === val}
                onClick={() => setReactivationHistory(val)}
                className={`min-h-[48px] px-3 rounded-md font-semibold cursor-pointer border-2 ${
                  reactivationHistory === val
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface border-outline text-primary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </ConfirmDialog>

      {/* Add / Edit Alarm Modal */}
      <ConfirmDialog
        open={alarmModalOpen}
        titleId="alarm-modal-title"
        title={editingAlarm ? 'Ubah Alarm Berobat' : 'Tambah Alarm Berobat'}
        icon={<Bell className="w-6 h-6" aria-hidden="true" />}
        onClose={() => setAlarmModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setAlarmModalOpen(false)}
              className="min-h-[48px] px-5 py-2.5 rounded-md border border-outline text-primary font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSaveAlarm}
              className="min-h-[48px] px-6 py-2.5 cmd-btn-gold cursor-pointer"
            >
              Simpan Alarm
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="alarm-title" className="font-semibold text-primary">
              Nama Jadwal (tanpa diagnosis)
            </label>
            <input
              id="alarm-title"
              type="text"
              value={alarmTitle}
              onChange={(e) => setAlarmTitle(e.target.value)}
              placeholder="Contoh: Terapi rutin pagi"
              className="min-h-[48px] px-3 rounded-md border border-outline bg-surface text-on-surface"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="alarm-date" className="font-semibold text-primary">
                Tanggal Kontrol
              </label>
              <input
                id="alarm-date"
                type="date"
                value={alarmDate}
                onChange={(e) => setAlarmDate(e.target.value)}
                className="min-h-[48px] px-3 rounded-md border border-outline bg-surface text-on-surface"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="alarm-time" className="font-semibold text-primary">
                Jam Kontrol
              </label>
              <input
                id="alarm-time"
                type="text"
                value={alarmTime}
                onChange={(e) => setAlarmTime(e.target.value)}
                placeholder="08.00"
                className="min-h-[48px] px-3 rounded-md border border-outline bg-surface text-on-surface"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="alarm-before" className="font-semibold text-primary">
                Ingatkan sebelumnya
              </label>
              <select
                id="alarm-before"
                value={alarmDaysBefore}
                onChange={(e) => setAlarmDaysBefore(Number(e.target.value))}
                className="min-h-[48px] px-3 rounded-md border border-outline bg-surface text-on-surface"
              >
                <option value={1}>1 hari sebelumnya</option>
                <option value={3}>3 hari sebelumnya</option>
                <option value={5}>5 hari sebelumnya</option>
                <option value={7}>7 hari sebelumnya</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="alarm-recur" className="font-semibold text-primary">
                Perulangan jadwal
              </label>
              <select
                id="alarm-recur"
                value={alarmRecurrence}
                onChange={(e) =>
                  setAlarmRecurrence(e.target.value as AlarmSchedule['recurrence'])
                }
                className="min-h-[48px] px-3 rounded-md border border-outline bg-surface text-on-surface"
              >
                <option value="dua_kali_seminggu">2 kali seminggu (Merah)</option>
                <option value="bulanan">Bulanan (Kuning)</option>
                <option value="sekali">Sekali saja</option>
              </select>
            </div>
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
};
