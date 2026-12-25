import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  ClipboardCheck,
  FileWarning,
  GitBranch,
  HelpCircle,
  MapPin,
  Settings2,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { BERANDA_FAQS } from '../data/patientsData';
import { PageRoute } from '../types';
import { IntiJaminan3D } from '../components/IntiJaminan3D';
import { AnimatedNumber } from '../components/AnimatedNumber';
import {
  RISK_GROUP_INFO,
  evaluateRoutes,
  getInsuranceStatusLabel,
  getShieldVisualState,
  getTicketStatusLabel,
  getUrgencyLabel,
} from '../utils/caseRules';
import { computeAnalytics, maskSmallCount } from '../utils/analytics';
import { formatDateId, formatDaysCountdownId } from '../utils/dateUtils';

interface BerandaPageProps {
  onNavigate: (route: PageRoute) => void;
}

const PROBLEM_CARDS = [
  {
    id: 'prob-1',
    icon: AlertTriangle,
    title: 'Tidak tahu sebelum berangkat',
    description:
      'Banyak pasien baru mengetahui kepesertaan nonaktif saat sudah tiba di meja pendaftaran rumah sakit.',
    meaning:
      'Ketidakpastian status yang terlambat diketahui membuat pasien panik saat hari kontrol tiba.',
    nextStep: 'Aktifkan Alarm Berobat di JAMIN CEK agar pengingat muncul 3 hari sebelum jadwal.',
    responsible: 'Pasien & keluarga',
    deadline: 'H-3 sebelum jadwal kontrol',
  },
  {
    id: 'prob-2',
    icon: MapPin,
    title: 'Bingung jalur yang harus ditempuh',
    description:
      'Aturan pengaktifan kembali, perbaikan data, dan alternatif jaminan sering sulit dipahami sendirian.',
    meaning:
      'Setiap kasus memiliki syarat berbeda seperti lama nonaktif, riwayat reaktivasi, dan kedekatan jadwal terapi.',
    nextStep: 'Gunakan peta Jalur A–D di JAMIN URUS untuk mengetahui alasan tiap jalur tersedia atau tidak.',
    responsible: 'Pendamping Muda',
    deadline: 'Saat tiket dibuat',
  },
  {
    id: 'prob-3',
    icon: FileWarning,
    title: 'Data keluarga tidak diperbaiki',
    description:
      'Kartu yang aktif sementara berisiko terputus lagi di bulan berikutnya jika data keluarga belum selaras.',
    meaning:
      'Setelah status pulih, pemutakhiran data di kelurahan atau Dinsos tetap perlu dikawal hingga tuntas.',
    nextStep: 'Lengkapi 4 tugas perbaikan data di JAMIN JAGA hingga pendamping mengonfirmasi.',
    responsible: 'Keluarga & Pendamping Muda',
    deadline: 'Maksimal akhir bulan berjalan',
  },
];

const TIMELINE_STEPS = [
  {
    step: '1',
    title: 'Pasang pengingat',
    description: 'Catat jadwal kontrol berulang di JAMIN CEK.',
    route: 'jamin-cek' as PageRoute,
  },
  {
    step: '2',
    title: 'Cek status mandiri',
    description: 'Periksa lewat kanal resmi lalu laporkan hasilnya.',
    route: 'jamin-cek' as PageRoute,
  },
  {
    step: '3',
    title: 'Buka jalur bantuan',
    description: 'Tiket otomatis terhubung ke pendamping.',
    route: 'jamin-urus' as PageRoute,
  },
  {
    step: '4',
    title: 'Keputusan Koordinator',
    description: 'Catat persetujuan setelah 5 berkas lengkap.',
    route: 'jamin-urus' as PageRoute,
  },
  {
    step: '5',
    title: 'Kawal perbaikan data',
    description: 'Selesaikan 4 segmen perisai di JAMIN JAGA.',
    route: 'jamin-jaga' as PageRoute,
  },
];

export const BerandaPage: React.FC<BerandaPageProps> = ({ onNavigate }) => {
  const {
    patients,
    tickets,
    activePatient,
    activeTicket,
    currentDate,
    lite2DMode,
    setLite2DMode,
    easyMode,
    role,
    openDetail,
    setEmergencyOpen,
    setPresentationOpen,
    setDemoSettingsOpen,
  } = useJamin();

  const analytics = computeAnalytics(patients, tickets, currentDate, 'semua', 'semua');
  const patientEval = evaluateRoutes(activePatient, currentDate, activeTicket);
  const insuranceLabel = getInsuranceStatusLabel(activePatient.status);
  const ticketLabel = getTicketStatusLabel(activeTicket?.status);
  const shieldVisualState = getShieldVisualState(activePatient, activeTicket);
  const urgency = getUrgencyLabel(patientEval.daysUntilVisit);
  const riskInfo = RISK_GROUP_INFO[activePatient.group];

  const openCoreShieldDetail = () => {
    const activeRouteNames = patientEval.routes
      .filter((r) => r.active)
      .map((r) => `Jalur ${r.id} (${r.title})`)
      .join(', ');

    openDetail({
      title: `Inti Jaminan · ${role === 'pasien' ? activePatient.nickname : `${activePatient.caseCode} (${activePatient.nickname})`}`,
      subtitle: `${activePatient.district} · Kelompok ${riskInfo.label} (${riskInfo.essayDefinition})`,
      status: `Jaminan: ${insuranceLabel} · Tiket: ${ticketLabel}`,
      statusTone:
        activePatient.status === 'aktif'
          ? 'success'
          : activePatient.status === 'pulih'
            ? 'info'
            : activePatient.status === 'nonaktif'
              ? 'danger'
              : 'gold',
      meaning:
        shieldVisualState === 'aktif'
          ? 'Perisai utuh bercahaya biru tenang menandakan Status Jaminan Aktif. Tetap cek ulang 3 hari sebelum jadwal.'
          : shieldVisualState === 'pulih'
            ? 'Kepingan perisai menyatu kembali setelah persetujuan Koordinator. Selesaikan 4 tugas perbaikan data di JAMIN JAGA.'
            : shieldVisualState === 'diproses'
              ? `Status Jaminan: ${insuranceLabel}, Status Tiket: ${ticketLabel}. Dua cincin orbit berputar menandakan tiket sedang dikawal pendamping.`
              : `Retakan emas berkedip menandakan Status Jaminan Nonaktif (${patientEval.inactiveLabel}). Jangan menunda terapi.`,
      nextStep:
        activePatient.status === 'aktif'
          ? 'Pertahankan Alarm Berobat di JAMIN CEK.'
          : activePatient.status === 'pulih'
            ? 'Buka JAMIN JAGA untuk menyelesaikan konfirmasi 4 segmen perbaikan data.'
            : activePatient.status === 'belum_cek'
              ? 'Buka JAMIN CEK untuk mencatat hasil pemeriksaan status.'
              : patientEval.needsCompanionCheck
                ? 'Tanggal mulai nonaktif atau riwayat reaktivasi belum diketahui — perlu diperiksa pendamping.'
                : `Jalur aktif saat ini: ${activeRouteNames || 'Jalur B (Perbaikan data)'}. Buka JAMIN URUS untuk rincian.`,
      responsible: activePatient.companion,
      deadline: `Jadwal: ${formatDateId(activePatient.nextVisitDate)} (${formatDaysCountdownId(patientEval.daysUntilVisit)})`,
      history: [
        {
          date: formatDateId(activePatient.lastCheckedDate),
          text: `Status Jaminan terakhir: ${insuranceLabel}.`,
        },
        ...(activeTicket
          ? activeTicket.activities.slice(-3).map((act) => ({
              date: formatDateId(act.date),
              text: `${act.actor}: ${act.description}`,
            }))
          : []),
      ],
      actionLabel:
        activePatient.status === 'pulih'
          ? 'Buka JAMIN JAGA'
          : activePatient.status === 'nonaktif'
            ? 'Buka JAMIN URUS'
            : 'Buka JAMIN CEK',
      onAction: () =>
        onNavigate(
          activePatient.status === 'pulih'
            ? 'jamin-jaga'
            : activePatient.status === 'nonaktif'
              ? 'jamin-urus'
              : 'jamin-cek'
        ),
    });
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Hero Command Center: stacks at 768–1279px (grid-cols-1 xl:grid-cols-12) */}
      <section className="cmd-hero p-5 sm:p-8 xl:p-10 text-white relative overflow-hidden">
        <div className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-8 items-center">
          <div className="xl:col-span-7 flex flex-col gap-5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-sky-glow/40 text-sky-glow font-semibold">
                <ShieldCheck className="w-5 h-5 text-gold shrink-0" aria-hidden="true" />
                <span>Pusat Komando JAMIN · Palembang</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gold/15 border border-gold/50 text-gold font-semibold capitalize">
                <UserCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Peran: {role}</span>
              </span>
            </div>

            <h1 className="font-display text-display-md sm:text-display-lg text-white leading-tight">
              Cek jaminan sebelum berobat.{' '}
              <span className="text-gold">Jangan sampai terkejut.</span>
            </h1>

            <p className="text-[18px] text-slate-100 leading-relaxed max-w-2xl">
              Pendampingan bagi pasien kronis dan keluarga agar status jaminan
              kesehatan selalu terpantau sejak sebelum hari kontrol, tanpa
              menunda terapi.
            </p>

            {/* Focused Case Summary (NO patient list on Pasien!) */}
            <div className="rounded-xl bg-[#041438]/80 border border-sky-glow/25 p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-white text-[18px]">
                  {activePatient.nickname}
                  {role !== 'pasien' && ` (${activePatient.caseCode})`}
                </span>
                <button
                  type="button"
                  onClick={() => setDemoSettingsOpen(true)}
                  className="min-h-[48px] px-3 rounded-lg border border-sky-glow/35 text-sky-glow font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-white/10"
                >
                  <Settings2 className="w-4 h-4" aria-hidden="true" />
                  <span>Pengaturan Demo</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full bg-white/15 text-white font-semibold">
                  Status Jaminan: {insuranceLabel}
                </span>
                <span className="px-3 py-1 rounded-full bg-blue/50 text-sky-glow font-semibold border border-sky-glow/40">
                  Status Tiket: {ticketLabel}
                </span>
                <span
                  className={`px-3 py-1 rounded-full font-semibold ${
                    activePatient.group === 'merah'
                      ? 'bg-error text-white'
                      : 'bg-gold text-dark-navy'
                  }`}
                >
                  Risiko {riskInfo.label}: {riskInfo.essayDefinition}
                </span>
                <span
                  className={`px-3 py-1 rounded-full font-semibold ${
                    urgency.tone === 'danger'
                      ? 'bg-red-950/90 text-red-200 border border-red-400'
                      : urgency.tone === 'warning'
                        ? 'bg-amber-950/90 text-amber-200 border border-gold'
                        : 'bg-sky-950/90 text-sky-200 border border-sky-glow'
                  }`}
                >
                  Urgensi: {urgency.label}
                </span>
              </div>

              <p className="text-slate-200 inline-flex items-center gap-2 tabular-nums">
                <CalendarClock className="w-5 h-5 text-gold shrink-0" aria-hidden="true" />
                <span>
                  Jadwal berikutnya: {formatDateId(activePatient.nextVisitDate)} (
                  {formatDaysCountdownId(patientEval.daysUntilVisit)})
                </span>
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('jamin-cek')}
                className="min-h-[48px] px-6 py-3 cmd-btn-gold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Mulai JAMIN CEK</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setPresentationOpen(true)}
                className="min-h-[48px] px-5 py-3 rounded-md border-2 border-white/50 text-white font-semibold hover:bg-white/10 cursor-pointer"
              >
                Mode Presentasi
              </button>

              <button
                type="button"
                onClick={() => setEmergencyOpen(true)}
                className="min-h-[48px] px-5 py-3 rounded-md bg-error text-white font-semibold hover:brightness-110 inline-flex items-center gap-2 cursor-pointer"
              >
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                <span>Darurat</span>
              </button>
            </div>
          </div>

          <div className="xl:col-span-5 flex flex-col items-center">
            <IntiJaminan3D
              visualState={shieldVisualState}
              lite2D={lite2DMode}
              onToggleLite2D={() => setLite2DMode(!lite2DMode)}
              onTap={openCoreShieldDetail}
            />
          </div>
        </div>
      </section>

      {/* Live Metrics Strip — hidden from Pasien (shows only own case!) */}
      {role !== 'pasien' && (
        <section
          aria-label="Ringkasan langsung 24 kasus ilustrasi"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          {[
            {
              label: 'Total Kasus Ilustrasi',
              value: analytics.totalPatients,
              suffix: '',
              display: String(analytics.totalPatients),
              sub: '14 Merah · 10 Kuning',
              tone: 'info' as const,
              meaning: 'Dihitung langsung dari 24 kasus anonim (14 Merah terapi rutin, 10 Kuning kontrol berkala).',
              nextStep: 'Buka Peta Hambatan untuk melihat analitik anonim lengkap.',
              target: 'peta-hambatan' as PageRoute,
            },
            {
              label: 'Tahu Sebelum Berobat',
              value: analytics.knownBeforeVisitPct,
              suffix: '%',
              display: `${analytics.knownBeforeVisitPct}%`,
              sub: `${maskSmallCount(analytics.knownCount)} kasus sudah melapor status`,
              tone: 'success' as const,
              meaning: 'Persentase kasus yang statusnya sudah dicek sebelum hari kontrol tiba.',
              nextStep: 'Laporkan hasil cek di JAMIN CEK.',
              target: 'jamin-cek' as PageRoute,
            },
            {
              label: 'Tiket Aktif',
              value: analytics.openTicketsCount,
              suffix: '',
              display: maskSmallCount(analytics.openTicketsCount),
              sub: `Lewat tenggat: ${maskSmallCount(analytics.overdueTicketsCount)}`,
              tone: analytics.overdueTicketsCount > 0 ? ('danger' as const) : ('gold' as const),
              meaning: 'Tiket terbuka atau diproses. Hitungan 1–4 disamarkan sebagai <5.',
              nextStep: 'Tangani tiket aktif melalui Ruang Pendamping.',
              target: 'ruang-pendamping' as PageRoute,
            },
            {
              label: 'Aktif & Data Lengkap',
              value: analytics.activeCompleteCount,
              suffix: '',
              display: maskSmallCount(analytics.activeCompleteCount),
              sub: 'Dikecualikan dari hambatan (Selesai)',
              tone: 'success' as const,
              meaning: 'Kasus aktif dengan keempat tugas data terkonfirmasi otomatis masuk tahap Selesai.',
              nextStep: 'Pantau sisa perbaikan data di JAMIN JAGA.',
              target: 'jamin-jaga' as PageRoute,
            },
          ].map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() =>
                openDetail({
                  title: kpi.label,
                  subtitle: 'Indikator Langsung JAMIN',
                  status: kpi.display,
                  statusTone: kpi.tone,
                  meaning: kpi.meaning,
                  nextStep: kpi.nextStep,
                  responsible: 'Koordinator & Pendamping Muda',
                  deadline: `Diperbarui per ${formatDateId(currentDate)}`,
                  history: [
                    {
                      date: formatDateId(currentDate),
                      text: `Dihitung otomatis dari ${patients.length} kasus anonim dan ${tickets.length} tiket.`,
                    },
                  ],
                  actionLabel: 'Buka Halaman Terkait',
                  onAction: () => onNavigate(kpi.target),
                })
              }
              className="cmd-card p-5 text-left flex flex-col gap-2 cursor-pointer hover:border-gold transition-all hover:-translate-y-0.5"
            >
              <span className="font-semibold text-surface-muted dark:text-sky-glow">
                {kpi.label}
              </span>
              <span className="font-display text-display-stat text-primary dark:text-white tabular-nums">
                {kpi.display === '<5' ? '<5' : <AnimatedNumber value={kpi.value} suffix={kpi.suffix} />}
              </span>
              <span className="text-surface-muted dark:text-slate-200">{kpi.sub}</span>
            </button>
          ))}
        </section>
      )}

      {/* Safety Cream Banner */}
      <section className="cmd-card-warm p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-full bg-gold text-dark-navy flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface-warm dark:text-gold">
              Tetap berangkat berobat sesuai jadwal dokter.
            </h2>
            <p className="text-on-surface-warm dark:text-amber-100">
              JAMIN tidak pernah menyuruh menunda terapi dan tidak meminta NIK,
              diagnosis, PIN, OTP, foto dokumen, atau uang.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEmergencyOpen(true)}
          className="min-h-[48px] px-5 py-2.5 rounded-md bg-error text-white font-semibold shrink-0 cursor-pointer hover:brightness-110"
        >
          Panduan Darurat
        </button>
      </section>

      {/* 3 Pillars */}
      <section aria-labelledby="pilar-title" className="flex flex-col gap-4">
        <h2
          id="pilar-title"
          className="font-headline text-headline-lg text-primary dark:text-white"
        >
          Tiga Pilar Pendampingan JAMIN
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              route: 'jamin-cek' as PageRoute,
              title: 'JAMIN CEK',
              icon: ClipboardCheck,
              badge: 'Langkah 1',
              desc: 'Atur Alarm Berobat berulang, periksa status secara mandiri lewat kanal resmi, dan laporkan hasilnya dengan radar pemindai.',
              detailStatus: 'Siap digunakan',
              nextStep: 'Buka JAMIN CEK untuk melaporkan status terbaru.',
            },
            {
              route: 'jamin-urus' as PageRoute,
              title: 'JAMIN URUS',
              icon: GitBranch,
              badge: 'Langkah 2',
              desc: 'Peta jalur bercahaya A sampai D, daftar periksa berkas di rumah, simulasi keputusan Koordinator, dan pesan ke pendamping.',
              detailStatus: `Tiket: ${ticketLabel}`,
              nextStep: 'Buka JAMIN URUS untuk melihat alasan ketersediaan setiap jalur.',
            },
            {
              route: 'jamin-jaga' as PageRoute,
              title: 'JAMIN JAGA',
              icon: ShieldCheck,
              badge: 'Langkah 3',
              desc: 'Perisai 4 segmen untuk mengawal perbaikan data keluarga setelah status pulih agar tidak terputus kembali.',
              detailStatus: `${activePatient.dataTasks.filter((t) => t.companionConfirmed).length} dari 4 tugas selesai`,
              nextStep: 'Buka JAMIN JAGA untuk melaporkan atau mengonfirmasi tugas data.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.route}
                className="cmd-card p-6 flex flex-col justify-between gap-5"
              >
                <button
                  type="button"
                  onClick={() =>
                    openDetail({
                      title: pillar.title,
                      subtitle: pillar.badge,
                      status: pillar.detailStatus,
                      statusTone: 'gold',
                      meaning: pillar.desc,
                      nextStep: pillar.nextStep,
                      responsible: 'Pasien, keluarga & Pendamping Muda',
                      deadline: 'Berkelanjutan sesuai jadwal terapi',
                      history: [
                        {
                          date: formatDateId(currentDate),
                          text: 'Terhubung langsung dengan state lokal aplikasi.',
                        },
                      ],
                      actionLabel: `Buka ${pillar.title}`,
                      onAction: () => onNavigate(pillar.route),
                    })
                  }
                  className="text-left flex flex-col gap-3 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-12 h-12 rounded-xl bg-primary text-gold flex items-center justify-center shrink-0">
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <span className="px-3 py-1 rounded-full bg-surface-container dark:bg-blue/40 text-primary dark:text-sky-glow font-semibold">
                      {pillar.badge}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-md text-primary dark:text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-surface-muted dark:text-slate-200 leading-relaxed">
                    {pillar.desc}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate(pillar.route)}
                  className="min-h-[48px] w-full px-4 py-2.5 cmd-btn-gold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Buka {pillar.title}</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {!easyMode && (
        <>
          <section aria-labelledby="masalah-title" className="flex flex-col gap-4">
            <h2
              id="masalah-title"
              className="font-headline text-headline-lg text-primary dark:text-white"
            >
              Masalah yang Sering Dihadapi Pasien
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {PROBLEM_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() =>
                      openDetail({
                        title: card.title,
                        subtitle: 'Masalah Utama di Lapangan',
                        status: 'Perlu pencegahan',
                        statusTone: 'warning',
                        meaning: card.meaning,
                        nextStep: card.nextStep,
                        responsible: card.responsible,
                        deadline: card.deadline,
                        history: [
                          {
                            date: formatDateId(currentDate),
                            text: 'Dirangkum dari pola hambatan yang dipantau pendamping.',
                          },
                        ],
                        actionLabel: role === 'pasien' ? 'Buka JAMIN CEK' : 'Lihat Peta Hambatan',
                        onAction: () => onNavigate(role === 'pasien' ? 'jamin-cek' : 'peta-hambatan'),
                      })
                    }
                    className="cmd-card p-6 text-left flex flex-col gap-3 cursor-pointer hover:border-sky-glow/70 transition-all"
                  >
                    <div className="w-12 h-12 rounded-full bg-surface-warm dark:bg-amber-950/60 text-secondary-dark dark:text-gold flex items-center justify-center">
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <h3 className="font-headline text-headline-sm text-primary dark:text-white">
                      {card.title}
                    </h3>
                    <p className="text-surface-muted dark:text-slate-200 leading-relaxed">
                      {card.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="alur-title" className="cmd-card p-6 sm:p-8 flex flex-col gap-5">
            <h2
              id="alur-title"
              className="font-headline text-headline-lg text-primary dark:text-white"
            >
              Alur Pendampingan 5 Langkah
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {TIMELINE_STEPS.map((st) => (
                <button
                  key={st.step}
                  type="button"
                  onClick={() =>
                    openDetail({
                      title: `Langkah ${st.step}: ${st.title}`,
                      subtitle: 'Alur Lengkap JAMIN',
                      status: 'Terhubung',
                      statusTone: 'info',
                      meaning: st.description,
                      nextStep: `Ketuk tombol di bawah untuk menuju halaman langkah ${st.step}.`,
                      responsible: 'Pasien, Pendamping & Koordinator',
                      deadline: 'Mengikuti jadwal terapi',
                      history: [
                        {
                          date: formatDateId(currentDate),
                          text: 'Seluruh langkah saling tersambung.',
                        },
                      ],
                      actionLabel: 'Buka Langkah Ini',
                      onAction: () => onNavigate(st.route),
                    })
                  }
                  className="cmd-subsurface p-4 text-left flex flex-col gap-2 cursor-pointer hover:border-gold transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-primary text-gold font-headline text-headline-sm flex items-center justify-center">
                    {st.step}
                  </span>
                  <h3 className="font-semibold text-primary dark:text-white">
                    {st.title}
                  </h3>
                  <p className="text-surface-muted dark:text-slate-200 leading-snug">
                    {st.description}
                  </p>
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="faq-beranda-title" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="faq-beranda-title"
                className="font-headline text-headline-lg text-primary dark:text-white"
              >
                Pertanyaan yang Sering Ditanyakan
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('bantuan')}
                className="min-h-[48px] px-4 rounded-md border border-outline dark:border-sky-glow/30 text-primary dark:text-sky-glow font-semibold cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
              >
                Lihat Semua Bantuan
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {BERANDA_FAQS.map((faq) => (
                <button
                  key={faq.question}
                  type="button"
                  onClick={() =>
                    openDetail({
                      title: faq.question,
                      subtitle: 'Jawaban Singkat',
                      status: 'Informasi resmi prototipe',
                      statusTone: 'info',
                      meaning: faq.answer,
                      nextStep: 'Buka halaman Bantuan & Keamanan bila perlu penjelasan tambahan.',
                      responsible: 'Tim Pendamping JAMIN',
                      deadline: 'Tersedia kapan saja',
                      history: [
                        {
                          date: formatDateId(currentDate),
                          text: 'Prototipe. Seluruh data adalah ilustrasi.',
                        },
                      ],
                      actionLabel: 'Buka Bantuan',
                      onAction: () => onNavigate('bantuan'),
                    })
                  }
                  className="cmd-card p-5 text-left flex items-start gap-3 cursor-pointer hover:border-gold transition-colors"
                >
                  <HelpCircle
                    className="w-6 h-6 text-secondary-dark dark:text-gold shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-semibold text-primary dark:text-white">
                      {faq.question}
                    </h3>
                    <p className="text-surface-muted dark:text-slate-200 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
