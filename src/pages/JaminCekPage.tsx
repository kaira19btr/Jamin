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
  Plus,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { AlarmSchedule, CekResult, PageRoute } from '../types';
import { RadarScanner } from '../components/RadarScanner';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { evaluateRoutes } from '../utils/caseRules';
import { diffDays, formatDateId } from '../utils/dateUtils';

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
    desc: 'Jika nonaktif, tiket pendampingan dibuat otomatis dan langsung masuk ke Ruang Pendamping.',
    meaning: 'Laporan status membantu pendamping menyiapkan jalur yang tepat sebelum jadwal terapi tiba.',
    nextStep: 'Pilih tombol Status aktif, Status nonaktif, atau Belum bisa cek.',
  },
];

const RISK_CARDS = [
  {
    id: 'merah',
    label: 'Kelompok Merah',
    colorClass: 'border-l-8 border-l-error',
    badgeClass: 'bg-error-container text-on-error-container',
    desc: 'Perlu pengecekan ketat karena status nonaktif atau jadwal berobat kurang dari 3 hari.',
    nextStep: 'Prioritaskan laporan di JAMIN URUS dan pastikan tetap berangkat berobat.',
  },
  {
    id: 'kuning',
    label: 'Kelompok Kuning',
    colorClass: 'border-l-8 border-l-gold',
    badgeClass: 'bg-warning-container text-on-warning-container',
    desc: 'Perlu pemantauan karena pernah reaktivasi, belum cek mandiri, atau data keluarga sedang dirapikan.',
    nextStep: 'Pastikan Alarm Berobat aktif dan lakukan pengecekan sebelum kontrol.',
  },
  {
    id: 'hijau',
    label: 'Kelompok Hijau',
    colorClass: 'border-l-8 border-l-success',
    badgeClass: 'bg-success-container text-on-success-container',
    desc: 'Status aktif dan data keluarga lengkap. Tetap cek berkala agar tidak terputus mendadak.',
    nextStep: 'Jaga jadwal pengingat bulan berikutnya.',
  },
];

export const JaminCekPage: React.FC<JaminCekPageProps> = ({ onNavigate }) => {
  const {
    patients,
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

  // Alarm modal state
  const [alarmModalOpen, setAlarmModalOpen] = useState(false);
  const [editingAlarm, setEditingAlarm] = useState<AlarmSchedule | null>(null);
  const [alarmTitle, setAlarmTitle] = useState('');
  const [alarmDate, setAlarmDate] = useState(activePatient.nextVisitDate);
  const [alarmTime, setAlarmTime] = useState('08.00');
  const [alarmDaysBefore, setAlarmDaysBefore] = useState(3);

  const patientAlarms = useMemo(
    () => alarms.filter((a) => a.patientId === activePatient.id),
    [alarms, activePatient.id]
  );

  const evaluation = evaluateRoutes(activePatient, currentDate, activeTicket);

  const handleReport = (result: CekResult) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setScanning(true);
    const delay = prefersReduced ? 50 : 1050;

    window.setTimeout(() => {
      const ticket = reportCekResult(activePatient.id, result);
      setScanning(false);
      if (result === 'aktif') {
        setLastReported({
          result,
          message: `Status ${activePatient.nickname} tercatat Aktif. Pengingat bulan depan tetap dijaga.`,
        });
      } else if (result === 'nonaktif') {
        setLastReported({
          result,
          ticketId: ticket?.id,
          message: ticket
            ? `Tiket ${ticket.id} dibuat/diperbarui untuk ${activePatient.nickname}. Jalur aktif: ${ticket.activeRoutes.join(', ')}. Muncul langsung di Ruang Pendamping & Peta Hambatan.`
            : `Status nonaktif tercatat untuk ${activePatient.nickname}.`,
        });
      } else {
        setLastReported({
          result,
          message: `${activePatient.nickname} ditandai Belum Bisa Cek. Pendamping ${activePatient.companion} diberi pemberitahuan untuk memandu lewat telepon.`,
        });
      }
    }, delay);
  };

  const openAddAlarm = () => {
    setEditingAlarm(null);
    setAlarmTitle(`Kontrol bulanan ${activePatient.nickname}`);
    setAlarmDate(activePatient.nextVisitDate);
    setAlarmTime(activePatient.nextVisitTime);
    setAlarmDaysBefore(3);
    setAlarmModalOpen(true);
  };

  const openEditAlarm = (alm: AlarmSchedule) => {
    setEditingAlarm(alm);
    setAlarmTitle(alm.title);
    setAlarmDate(alm.visitDate);
    setAlarmTime(alm.visitTime);
    setAlarmDaysBefore(alm.reminderDaysBefore);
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
      });
    } else {
      addAlarm({
        patientId: activePatient.id,
        title: alarmTitle.trim(),
        visitDate: alarmDate,
        visitTime: alarmTime.trim() || '08.00',
        enabled: true,
        reminderDaysBefore: Number(alarmDaysBefore) || 3,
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
              Periksa status jaminan secara mandiri sebelum hari kontrol, atur
              Alarm Berobat, dan laporkan hasilnya tanpa data sensitif.
            </p>
          </div>
          <div className="cmd-subsurface p-3 min-w-[260px] flex flex-col gap-1.5">
            <label
              htmlFor="cek-patient-select"
              className="font-semibold text-primary dark:text-sky-glow flex items-center gap-2"
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Pilih Pasien</span>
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
              {patients.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.nickname} — {pt.status.replace('_', ' ')} ({pt.district})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Snapshot Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() =>
              openDetail({
                title: `Status ${activePatient.nickname}`,
                subtitle: activePatient.district,
                status: activePatient.status.replace('_', ' '),
                statusTone:
                  activePatient.status === 'aktif'
                    ? 'success'
                    : activePatient.status === 'nonaktif'
                      ? 'danger'
                      : 'gold',
                meaning: `Kelompok risiko ${activePatient.group.toUpperCase()}. Pernah reaktivasi: ${
                  activePatient.everReactivated ? 'Ya' : 'Belum'
                }. Lama nonaktif saat ini: ${evaluation.inactiveMonths} bulan.`,
                nextStep: 'Laporkan hasil cek terbaru di bagian "Apa hasilnya?" di bawah.',
                responsible: activePatient.companion,
                deadline: formatDateId(activePatient.nextVisitDate),
                history: [
                  {
                    date: formatDateId(activePatient.lastCheckedDate),
                    text: `Pengecekan terakhir tercatat.`,
                  },
                ],
              })
            }
            className="cmd-subsurface p-4 text-left cursor-pointer hover:border-gold transition-colors"
          >
            <span className="text-surface-muted dark:text-slate-300 block">Status Saat Ini</span>
            <span className="font-headline text-headline-sm text-primary dark:text-white capitalize">
              {activePatient.status.replace('_', ' ')}
            </span>
          </button>

          <div className="cmd-subsurface p-4">
            <span className="text-surface-muted dark:text-slate-300 block">Lama Nonaktif</span>
            <span className="font-headline text-headline-sm text-primary dark:text-gold tabular-nums">
              {evaluation.inactiveMonths} bulan
            </span>
          </div>

          <div className="cmd-subsurface p-4">
            <span className="text-surface-muted dark:text-slate-300 block">Riwayat Reaktivasi</span>
            <span className="font-headline text-headline-sm text-primary dark:text-white">
              {activePatient.everReactivated ? 'Sudah pernah' : 'Belum pernah'}
            </span>
          </div>
        </div>
      </section>

      {/* Alarm Berobat CRUD Section */}
      <section className="cmd-card p-6 flex flex-col gap-4">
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
                Tambah, ubah, hapus, atau tunda jadwal pengingat kontrol bulanan.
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
            Belum ada alarm khusus untuk {activePatient.nickname}. Ketuk{' '}
            <strong>Tambah Alarm</strong> agar pengingat otomatis aktif saat
            Mesin Waktu bergerak.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {patientAlarms.map((alm) => {
              const effectiveDate =
                alm.snoozedUntil && alm.snoozedUntil > alm.visitDate
                  ? alm.snoozedUntil
                  : alm.visitDate;
              const daysLeft = diffDays(currentDate, effectiveDate);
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
                        meaning: `Pengingat muncul ${alm.reminderDaysBefore} hari sebelum jadwal kontrol.`,
                        nextStep: urgent
                          ? 'Jadwal kontrol sudah dekat! Segera cek status di bawah.'
                          : 'Biarkan alarm aktif agar Mesin Waktu memicu pemberitahuan otomatis.',
                        responsible: `Pasien & ${activePatient.companion}`,
                        deadline: `${formatDateId(effectiveDate)} pukul ${alm.visitTime}`,
                        history: [
                          {
                            date: formatDateId(alm.visitDate),
                            text: 'Jadwal kontrol awal.',
                          },
                          ...(alm.snoozedUntil
                            ? [
                                {
                                  date: formatDateId(alm.snoozedUntil),
                                  text: 'Alarm ditunda sementara.',
                                },
                              ]
                            : []),
                        ],
                      })
                    }
                    className="text-left flex flex-col gap-1.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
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
                        {daysLeft < 0
                          ? `Lewat ${Math.abs(daysLeft)}h`
                          : daysLeft === 0
                            ? 'Hari ini'
                            : `${daysLeft} hari lagi`}
                      </span>
                    </div>
                    <p className="text-surface-muted dark:text-slate-200 inline-flex items-center gap-2 tabular-nums">
                      <CalendarClock className="w-4 h-4 text-gold" aria-hidden="true" />
                      <span>
                        {formatDateId(effectiveDate)} · Pukul {alm.visitTime} WIB
                      </span>
                    </p>
                    <p className="text-surface-muted dark:text-slate-300 inline-flex items-center gap-2">
                      <Clock className="w-4 h-4" aria-hidden="true" />
                      <span>
                        Ingatkan {alm.reminderDaysBefore} hari sebelumnya
                        {alm.snoozedUntil ? ' (ditunda)' : ''}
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
                      className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 text-primary dark:text-white font-semibold cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
                    >
                      Tunda 1 hari
                    </button>
                    <button
                      type="button"
                      onClick={() => snoozeAlarm(alm.id, 3)}
                      className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 text-primary dark:text-white font-semibold cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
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
                      className="min-h-[48px] min-w-[48px] rounded-md border border-error/50 text-error inline-flex items-center justify-center cursor-pointer hover:bg-error-container/40"
                    >
                      <Trash2 className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Main Action: Apa hasilnya? + RadarScanner */}
      <section className="cmd-card p-6 flex flex-col gap-5">
        <div>
          <h2 className="font-headline text-headline-lg text-primary dark:text-white">
            Apa hasil pemeriksaan status {activePatient.nickname}?
          </h2>
          <p className="text-surface-muted dark:text-slate-200">
            Pilih hasil sesuai yang terlihat di kanal resmi. Laporan langsung
            memperbarui Ruang Pendamping dan Peta Hambatan.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            disabled={scanning}
            onClick={() => handleReport('aktif')}
            className="min-h-[68px] p-5 rounded-xl border-2 border-success bg-success-container text-on-success-container font-headline text-headline-sm flex items-center justify-center gap-2 cursor-pointer hover:brightness-95 disabled:opacity-60"
          >
            <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>Status aktif</span>
          </button>

          <button
            type="button"
            disabled={scanning}
            onClick={() => handleReport('nonaktif')}
            className="min-h-[68px] p-5 rounded-xl cmd-btn-gold font-headline text-headline-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <AlertTriangle className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>Status nonaktif</span>
          </button>

          <button
            type="button"
            disabled={scanning}
            onClick={() => handleReport('belum')}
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
                  ? `Menghubungkan laporan ${activePatient.nickname} ke Ruang Pendamping dan Peta Hambatan...`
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
                    <button
                      type="button"
                      onClick={() => onNavigate('ruang-pendamping')}
                      className="min-h-[48px] px-5 py-2.5 rounded-md border border-outline dark:border-sky-glow/40 text-primary dark:text-white font-semibold cursor-pointer"
                    >
                      Lihat di Ruang Pendamping
                    </button>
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

      {/* Self-Check 3 Steps & Risk Groups */}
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
                      history: [
                        {
                          date: formatDateId(currentDate),
                          text: 'Tidak memerlukan unggah foto dokumen atau OTP.',
                        },
                      ],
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
              Arti Kelompok Risiko
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {RISK_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() =>
                    openDetail({
                      title: card.label,
                      subtitle: 'Pengelompokan Prioritas',
                      status: card.label,
                      statusTone:
                        card.id === 'merah'
                          ? 'danger'
                          : card.id === 'kuning'
                            ? 'warning'
                            : 'success',
                      meaning: card.desc,
                      nextStep: card.nextStep,
                      responsible: 'Pendamping Muda & Koordinator',
                      deadline: 'Evaluasi setiap hari',
                      history: [
                        {
                          date: formatDateId(currentDate),
                          text: 'Kelompok digunakan untuk mengurutkan antrean di Ruang Pendamping.',
                        },
                      ],
                    })
                  }
                  className={`cmd-card p-5 text-left flex flex-col gap-2 cursor-pointer hover:border-gold ${card.colorClass}`}
                >
                  <span
                    className={`inline-flex self-start px-3 py-1 rounded-full font-semibold ${card.badgeClass}`}
                  >
                    {card.label}
                  </span>
                  <p className="text-surface-muted dark:text-slate-200 leading-relaxed">
                    {card.desc}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Privacy reminder */}
      <div className="cmd-card-warm p-4 flex items-center gap-3">
        <ShieldAlert className="w-6 h-6 text-secondary-dark dark:text-gold shrink-0" aria-hidden="true" />
        <p className="text-on-surface-warm dark:text-amber-100 font-medium">
          JAMIN tidak meminta NIK, diagnosis, PIN, OTP, foto dokumen, atau uang.
          Tetap berangkat berobat sesuai jadwal dokter.
        </p>
      </div>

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
              placeholder="Contoh: Kontrol bulanan pagi"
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
          <div className="flex flex-col gap-1">
            <label htmlFor="alarm-before" className="font-semibold text-primary">
              Ingatkan berapa hari sebelum jadwal?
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
        </div>
      </ConfirmDialog>
    </div>
  );
};
