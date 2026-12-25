import React from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { BELAJAR_MANDIRI_ITEMS } from '../data/patientsData';
import { DataCorrectionTask, PageRoute } from '../types';
import { JagaShield4 } from '../components/JagaShield4';
import { MessagePanel } from '../components/MessagePanel';
import { diffDays, formatDateId } from '../utils/dateUtils';

interface JaminJagaPageProps {
  onNavigate: (route: PageRoute) => void;
}

export const JaminJagaPage: React.FC<JaminJagaPageProps> = ({ onNavigate }) => {
  const {
    patients,
    activePatient,
    selectActivePatient,
    role,
    currentDate,
    reportDataTask,
    confirmDataTask,
    openDetail,
    easyMode,
  } = useJamin();

  const tasks = activePatient.dataTasks;
  const confirmedCount = tasks.filter((t) => t.companionConfirmed).length;
  const daysToVisit = diffDays(currentDate, activePatient.nextVisitDate);

  const openTaskDetail = (task: DataCorrectionTask) => {
    openDetail({
      title: `Tugas ${task.step}: ${task.label}`,
      subtitle: `JAMIN JAGA · ${activePatient.nickname}`,
      status: task.companionConfirmed
        ? 'Dikonfirmasi pendamping'
        : task.patientReported
          ? 'Dilaporkan pasien (menunggu konfirmasi)'
          : 'Belum selesai',
      statusTone: task.companionConfirmed
        ? 'success'
        : task.patientReported
          ? 'gold'
          : 'warning',
      meaning: task.meaning,
      nextStep: task.companionConfirmed
        ? 'Tugas ini sudah lengkap dan segmen perisai menyala biru.'
        : task.patientReported
          ? 'Ganti peran ke Pendamping atau Koordinator untuk mengonfirmasi tugas ini.'
          : 'Pasien atau keluarga dapat menekan "Laporkan Selesai" bila langkah telah dikerjakan.',
      responsible: task.responsible,
      deadline: formatDateId(task.deadline),
      history: [
        {
          date: formatDateId(task.updatedAt),
          text: task.companionConfirmed
            ? `Dikonfirmasi selesai oleh ${activePatient.companion}.`
            : task.patientReported
              ? 'Dilaporkan selesai oleh pasien.'
              : 'Menunggu penyelesaian langkah.',
        },
      ],
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Active Patient Selector */}
      <section className="cmd-card p-6 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="font-semibold text-secondary-dark dark:text-gold">
              Langkah 3 · Pemulihan &amp; Pencegahan
            </span>
            <h1 className="font-display text-display-md text-primary dark:text-white">
              JAMIN JAGA
            </h1>
            <p className="text-surface-muted dark:text-slate-200 max-w-2xl">
              Setelah status disetujui dan pulih, keempat segmen perisai harus
              menyala biru setelah dikonfirmasi pendamping agar status tidak
              terputus lagi bulan depan.
            </p>
          </div>
          <div className="cmd-subsurface p-3 min-w-[260px] flex flex-col gap-1.5">
            <label
              htmlFor="jaga-patient-select"
              className="font-semibold text-primary dark:text-sky-glow flex items-center gap-2"
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Pilih Pasien</span>
            </label>
            <select
              id="jaga-patient-select"
              value={activePatient.id}
              onChange={(e) => selectActivePatient(e.target.value)}
              className="min-h-[48px] rounded-md border border-outline dark:border-sky-glow/30 bg-surface dark:bg-deep-space text-on-surface dark:text-white px-3 font-medium"
            >
              {patients.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.nickname} — {pt.status.replace('_', ' ')} (
                  {pt.dataTasks.filter((t) => t.companionConfirmed).length}/4 segmen)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="px-3.5 py-1.5 rounded-full bg-surface-container dark:bg-blue/40 text-primary dark:text-sky-glow font-semibold capitalize">
            Status pasien: {activePatient.status.replace('_', ' ')}
          </span>
          <span className="px-3.5 py-1.5 rounded-full bg-surface-warm dark:bg-amber-950/60 text-on-surface-warm dark:text-gold font-semibold">
            Peran aktif: {role}
          </span>
          {confirmedCount === 4 && (
            <span className="px-3.5 py-1.5 rounded-full bg-success-container text-on-success-container font-semibold inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              <span>Seluruh tugas data selesai · Status Aktif!</span>
            </span>
          )}
        </div>
      </section>

      {/* Main 4-Segment Shield + Task List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 cmd-card p-6 flex flex-col items-center gap-4">
          <h2 className="font-headline text-headline-md text-primary dark:text-white self-start">
            Perisai 4 Segmen Data
          </h2>
          <JagaShield4 tasks={tasks} onSelectTask={openTaskDetail} />
          <div className="w-full cmd-subsurface p-4 flex items-center justify-between gap-3">
            <div>
              <span className="text-surface-muted dark:text-slate-300 block">
                Kontrol berikutnya
              </span>
              <span className="font-headline text-headline-sm text-primary dark:text-white tabular-nums">
                {formatDateId(activePatient.nextVisitDate)}
              </span>
            </div>
            <span
              className={`px-3 py-1 rounded-full font-semibold tabular-nums ${
                daysToVisit < 3
                  ? 'bg-error-container text-on-error-container'
                  : 'bg-surface-container dark:bg-blue/40 text-primary dark:text-sky-glow'
              }`}
            >
              {daysToVisit < 0
                ? `Lewat ${Math.abs(daysToVisit)}h`
                : daysToVisit === 0
                  ? 'Hari ini'
                  : `${daysToVisit} hari lagi`}
            </span>
          </div>
        </section>

        <section className="lg:col-span-7 cmd-card p-6 flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-headline-md text-primary dark:text-white">
              4 Tugas Perbaikan Data · {activePatient.nickname}
            </h2>
            <p className="text-surface-muted dark:text-slate-200">
              Pasien melaporkan selesai (segmen emas), lalu Pendamping atau
              Koordinator mengonfirmasi (segmen biru).
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {tasks.map((task) => {
              const borderClass = task.companionConfirmed
                ? 'border-2 border-sky-glow'
                : task.patientReported
                  ? 'border-2 border-gold'
                  : 'border border-outline-variant dark:border-sky-glow/20';

              return (
                <div
                  key={task.id}
                  className={`cmd-subsurface p-4 rounded-xl flex flex-col gap-3 ${borderClass}`}
                >
                  <button
                    type="button"
                    onClick={() => openTaskDetail(task)}
                    className="text-left flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-headline text-headline-sm shrink-0 ${
                          task.companionConfirmed
                            ? 'bg-sky-glow text-dark-navy'
                            : task.patientReported
                              ? 'bg-gold text-dark-navy'
                              : 'bg-primary text-white'
                        }`}
                      >
                        {task.step}
                      </span>
                      <div>
                        <h3 className="font-headline text-headline-sm text-primary dark:text-white">
                          {task.label}
                        </h3>
                        <p className="text-surface-muted dark:text-slate-200 leading-snug">
                          {task.meaning}
                        </p>
                        <p className="text-surface-muted dark:text-slate-300 mt-1 tabular-nums">
                          Batas: {formatDateId(task.deadline)} · {task.responsible}
                        </p>
                      </div>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant/60 dark:border-white/10">
                    <span
                      className={`px-3 py-1 rounded-full font-semibold ${
                        task.companionConfirmed
                          ? 'bg-success-container text-on-success-container'
                          : task.patientReported
                            ? 'bg-warning-container text-on-warning-container'
                            : 'bg-surface-container dark:bg-white/10 text-surface-muted dark:text-slate-200'
                      }`}
                    >
                      {task.companionConfirmed
                        ? 'Dikonfirmasi'
                        : task.patientReported
                          ? 'Menunggu konfirmasi pendamping'
                          : 'Belum dilaporkan'}
                    </span>

                    <div className="flex flex-wrap gap-2">
                      {!task.patientReported && !task.companionConfirmed && (
                        <button
                          type="button"
                          onClick={() => reportDataTask(activePatient.id, task.id)}
                          className="min-h-[48px] px-4 py-2 cmd-btn-gold cursor-pointer"
                        >
                          Laporkan Selesai
                        </button>
                      )}
                      {!task.companionConfirmed && role !== 'pasien' && (
                        <button
                          type="button"
                          onClick={() => confirmDataTask(activePatient.id, task.id)}
                          className="min-h-[48px] px-4 py-2 rounded-md bg-success text-white font-semibold cursor-pointer hover:brightness-110"
                        >
                          Konfirmasi Diperbaiki
                        </button>
                      )}
                      {!task.companionConfirmed && role === 'pasien' && task.patientReported && (
                        <span className="text-surface-muted dark:text-slate-300 inline-flex items-center gap-1.5">
                          <Clock className="w-4 h-4" aria-hidden="true" />
                          <span>Ganti ke peran Pendamping untuk konfirmasi</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Follow-up Messaging */}
      <MessagePanel
        patientId={activePatient.id}
        title={`Koordinasi Perbaikan Data · ${activePatient.nickname}`}
      />

      {/* Secondary sections */}
      {!easyMode && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <button
              type="button"
              onClick={() =>
                openDetail({
                  title: 'Kalender Cek Ulang Berikutnya',
                  subtitle: activePatient.nickname,
                  status: daysToVisit < 3 ? 'Mendesak' : 'Terjadwal',
                  statusTone: daysToVisit < 3 ? 'danger' : 'info',
                  meaning: 'Membiasakan cek status 3 hari sebelum kontrol mencegah kejutan di fasilitas kesehatan.',
                  nextStep: 'Atur atau tunda jadwal di Alarm Berobat pada halaman JAMIN CEK.',
                  responsible: `Pasien & ${activePatient.companion}`,
                  deadline: formatDateId(activePatient.nextVisitDate),
                  history: [
                    {
                      date: formatDateId(currentDate),
                      text: `Tanggal kontrol berikutnya tercatat ${formatDateId(activePatient.nextVisitDate)}.`,
                    },
                  ],
                  actionLabel: 'Buka JAMIN CEK',
                  onAction: () => onNavigate('jamin-cek'),
                })
              }
              className="cmd-card p-6 text-left flex flex-col gap-3 cursor-pointer hover:border-gold"
            >
              <div className="flex items-center gap-3">
                <CalendarDays className="w-6 h-6 text-gold" aria-hidden="true" />
                <h2 className="font-headline text-headline-md text-primary dark:text-white">
                  Periode Pemutakhiran
                </h2>
              </div>
              <p className="text-surface-muted dark:text-slate-200 leading-relaxed">
                Jadwal cek ulang disarankan tiga hari sebelum kontrol pada{' '}
                <strong>{formatDateId(activePatient.nextVisitDate)}</strong> pukul{' '}
                <strong>{activePatient.nextVisitTime} WIB</strong>.
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                openDetail({
                  title: 'Riwayat Pemantauan Data',
                  subtitle: activePatient.nickname,
                  status: `${confirmedCount} dari 4 tugas selesai`,
                  statusTone: confirmedCount === 4 ? 'success' : 'gold',
                  meaning: 'Ringkasan konfirmasi tugas perbaikan data keluarga yang dicatat di JAMIN JAGA.',
                  nextStep: 'Teruskan konfirmasi dengan pendamping hingga keempat segmen menyala biru.',
                  responsible: activePatient.companion,
                  deadline: 'Akhir bulan berjalan',
                  history: tasks.map((t) => ({
                    date: formatDateId(t.updatedAt),
                    text: `${t.label}: ${
                      t.companionConfirmed
                        ? 'Dikonfirmasi pendamping'
                        : t.patientReported
                          ? 'Dilaporkan pasien'
                          : 'Belum selesai'
                    }`,
                  })),
                })
              }
              className="cmd-card p-6 text-left flex flex-col gap-3 cursor-pointer hover:border-gold"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-6 h-6 text-sky-glow" aria-hidden="true" />
                <h2 className="font-headline text-headline-md text-primary dark:text-white">
                  Riwayat Pengingat
                </h2>
              </div>
              <p className="text-surface-muted dark:text-slate-200 leading-relaxed">
                {confirmedCount} dari 4 segmen telah dikonfirmasi oleh{' '}
                <strong>{activePatient.companion}</strong>. Ketuk kartu ini untuk
                melihat seluruh riwayat tugas.
              </p>
            </button>
          </div>

          <section className="flex flex-col gap-4">
            <h2 className="font-headline text-headline-lg text-primary dark:text-white flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-gold" aria-hidden="true" />
              <span>Belajar Mandiri</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {BELAJAR_MANDIRI_ITEMS.map((item) => (
                <button
                  key={item.step}
                  type="button"
                  onClick={() =>
                    openDetail({
                      title: item.title,
                      subtitle: `Belajar Mandiri · Bagian ${item.step}`,
                      status: 'Panduan singkat',
                      statusTone: 'info',
                      meaning: item.description,
                      nextStep: 'Diskusikan bersama keluarga atau Pendamping Muda saat kontrol berikutnya.',
                      responsible: 'Keluarga & Pendamping Muda',
                      deadline: 'Fleksibel',
                      history: [
                        {
                          date: formatDateId(currentDate),
                          text: 'Materi ilustratif tanpa data sensitif.',
                        },
                      ],
                    })
                  }
                  className="cmd-card p-5 text-left flex flex-col gap-2 cursor-pointer hover:border-gold"
                >
                  <span className="w-9 h-9 rounded-full bg-primary text-gold font-bold flex items-center justify-center">
                    {item.step}
                  </span>
                  <h3 className="font-headline text-headline-sm text-primary dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-surface-muted dark:text-slate-200 leading-relaxed">
                    {item.description}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
