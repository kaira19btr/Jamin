import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  Download,
  Filter,
  Lock,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import {
  BottleneckStageKey,
  DistrictKey,
  PageRoute,
  PatientRecord,
} from '../types';
import {
  BOTTLENECK_LABELS,
  computeAnalytics,
  downloadAnalyticsCsv,
  getEffectiveStage,
  maskSmallCount,
} from '../utils/analytics';
import { AnimatedCaseFlow } from '../components/AnimatedCaseFlow';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  RISK_GROUP_INFO,
  getInsuranceStatusLabel,
  getTicketStatusLabel,
  getUrgencyLabel,
} from '../utils/caseRules';
import {
  diffDays,
  formatDateId,
  formatDaysShortLabelId,
  formatDecimalId,
  formatInactiveDurationId,
  inactiveMonthsOrNull,
} from '../utils/dateUtils';

interface PetaHambatanPageProps {
  onNavigate: (route: PageRoute) => void;
}

const DISTRICTS: (DistrictKey | 'semua')[] = [
  'semua',
  'Kecamatan 1',
  'Kecamatan 2',
  'Kecamatan 3',
];

type SortKey = 'code' | 'visit' | 'inactive' | 'risk';

const RISK_ORDER: Record<PatientRecord['group'], number> = {
  merah: 0,
  kuning: 1,
  hijau: 2,
};

export const PetaHambatanPage: React.FC<PetaHambatanPageProps> = ({
  onNavigate,
}) => {
  const { patients, tickets, currentDate, role, openDetail } = useJamin();

  const [district, setDistrict] = useState<DistrictKey | 'semua'>('semua');
  const [stageFilter, setStageFilter] = useState<BottleneckStageKey | 'semua'>('semua');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('risk');
  const [exportOpen, setExportOpen] = useState(false);

  const analytics = useMemo(
    () => computeAnalytics(patients, tickets, currentDate, district, stageFilter),
    [patients, tickets, currentDate, district, stageFilter]
  );

  const handleToggleStage = (stage: BottleneckStageKey) => {
    setStageFilter((prev) => (prev === stage ? 'semua' : stage));
  };

  // Anonymous case rows ONLY — zero nicknames exposed on Peta Hambatan
  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients
      .filter((p) => {
        const effStage = getEffectiveStage(p);
        if (district !== 'semua' && p.district !== district) return false;
        if (stageFilter !== 'semua' && effStage !== stageFilter) return false;
        if (
          q &&
          !p.caseCode.toLowerCase().includes(q) &&
          !p.district.toLowerCase().includes(q) &&
          !BOTTLENECK_LABELS[effStage].toLowerCase().includes(q) &&
          !RISK_GROUP_INFO[p.group].label.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortKey === 'code') return a.caseCode.localeCompare(b.caseCode, 'id');
        if (sortKey === 'visit') {
          return (
            diffDays(currentDate, a.nextVisitDate) -
            diffDays(currentDate, b.nextVisitDate)
          );
        }
        if (sortKey === 'inactive') {
          const ma = inactiveMonthsOrNull(a.inactiveSince, currentDate, a.inactiveUnknown) ?? -1;
          const mb = inactiveMonthsOrNull(b.inactiveSince, currentDate, b.inactiveUnknown) ?? -1;
          return mb - ma;
        }
        return RISK_ORDER[a.group] - RISK_ORDER[b.group];
      });
  }, [patients, district, stageFilter, search, sortKey, currentDate]);

  if (role === 'pasien') {
    return (
      <div className="cmd-card p-8 flex flex-col items-center text-center gap-4">
        <Lock className="w-10 h-10 text-gold" aria-hidden="true" />
        <h1 className="font-headline text-headline-lg text-primary dark:text-white">
          Halaman Khusus Pendamping &amp; Koordinator
        </h1>
        <p className="text-surface-muted dark:text-slate-200 max-w-xl">
          Untuk menjaga privasi, akun Pasien hanya menampilkan kasus pribadi Anda
          tanpa daftar kasus atau peta hambatan wilayah.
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

  const maxBar = Math.max(1, ...analytics.bars.map((b) => b.rawCount));
  const districtLabel = district === 'semua' ? 'Semua Wilayah' : district;
  const stageLabel =
    stageFilter === 'semua' ? 'Semua Tahap' : BOTTLENECK_LABELS[stageFilter];

  const getTicketForPatient = (patientId: string) =>
    [...tickets]
      .filter((t) => t.patientId === patientId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  const handleDownloadCsv = () => {
    const anonymousCases = filteredCases.map((pt) => {
      const effStage = getEffectiveStage(pt);
      const inactiveText =
        pt.status === 'aktif' || pt.status === 'pulih'
          ? 'Tidak berlaku'
          : formatInactiveDurationId(pt.inactiveSince, currentDate, pt.inactiveUnknown);
      const daysLeft = diffDays(currentDate, pt.nextVisitDate);
      return {
        caseCode: pt.caseCode,
        district: pt.district,
        group: RISK_GROUP_INFO[pt.group].label,
        status: getInsuranceStatusLabel(pt.status),
        stage: BOTTLENECK_LABELS[effStage],
        inactiveText,
        daysToVisitText: `${formatDateId(pt.nextVisitDate)} (${formatDaysShortLabelId(daysLeft)})`,
      };
    });

    downloadAnalyticsCsv(
      analytics,
      districtLabel,
      stageLabel,
      formatDateId(currentDate),
      anonymousCases
    );
    setExportOpen(false);
  };

  // Build SVG polyline points for monthly trend
  const chartW = 540;
  const chartH = 190;
  const padX = 42;
  const padY = 24;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;
  const getPoint = (idx: number, pct: number) => {
    const x =
      padX + (idx / Math.max(1, analytics.monthlyTrend.length - 1)) * innerW;
    const y = padY + (1 - pct / 100) * innerH;
    return `${x},${y}`;
  };
  const tahuPoints = analytics.monthlyTrend
    .map((m, i) => getPoint(i, m.tahuPct))
    .join(' ');
  const perbaikanPoints = analytics.monthlyTrend
    .map((m, i) => getPoint(i, m.perbaikanPct))
    .join(' ');

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Global Filters */}
      <section className="cmd-card p-6 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="font-semibold text-secondary-dark dark:text-gold">
              Analitik Anonim · 24 Kasus Ilustrasi
            </span>
            <h1 className="font-display text-display-md text-primary dark:text-white">
              Peta Hambatan
            </h1>
            <p className="text-surface-muted dark:text-slate-200 max-w-2xl">
              Seluruh angka dihitung langsung tanpa menampilkan nama panggilan.
              Kasus <strong>Aktif &amp; data 4/4</strong> berstatus{' '}
              <strong>Selesai</strong> dan dikecualikan dari hitungan hambatan.
              Jumlah 1 sampai 4 selalu disamarkan sebagai <strong>&lt;5</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="min-h-[48px] px-5 py-2.5 cmd-btn-gold inline-flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Download className="w-5 h-5" aria-hidden="true" />
            <span>Unduh Ringkasan (CSV)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant dark:border-sky-glow/20">
          <span className="font-semibold text-primary dark:text-sky-glow inline-flex items-center gap-1.5 mr-1">
            <Filter className="w-5 h-5" aria-hidden="true" />
            <span>Wilayah:</span>
          </span>
          {DISTRICTS.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={district === d}
              onClick={() => setDistrict(d)}
              className={`min-h-[48px] px-4 rounded-lg font-semibold cursor-pointer ${
                district === d
                  ? 'cmd-btn-gold'
                  : 'cmd-subsurface text-primary dark:text-slate-100 hover:border-gold'
              }`}
            >
              {d === 'semua' ? 'Semua Wilayah' : d}
            </button>
          ))}
          {stageFilter !== 'semua' && (
            <button
              type="button"
              onClick={() => setStageFilter('semua')}
              className="min-h-[48px] px-4 rounded-lg border border-gold text-primary dark:text-gold font-semibold cursor-pointer"
            >
              Tahap: {BOTTLENECK_LABELS[stageFilter]} ✕
            </button>
          )}
        </div>
      </section>

      {/* Live KPI Grid */}
      <section
        data-demo-id="peta-kpi-section"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {[
          {
            title: 'Tahu Sebelum Berobat',
            raw: analytics.knownBeforeVisitPct,
            suffix: '%',
            display: `${analytics.knownBeforeVisitPct}%`,
            sub: `${maskSmallCount(analytics.knownCount)} dari ${maskSmallCount(analytics.totalPatients)} kasus`,
            meaning: 'Proporsi kasus terfilter yang statusnya sudah diketahui sebelum terapi.',
            tone: 'success' as const,
          },
          {
            title: 'Median Menuju Kepastian',
            raw: analytics.medianDaysToResolution,
            suffix: ' hari',
            display: `${formatDecimalId(analytics.medianDaysToResolution, 0)} hari`,
            sub: 'Dari tiket dibuat hingga keputusan/hari ini',
            meaning: 'Nilai tengah lama penyelesaian tiket pendampingan yang aktif pada filter ini.',
            tone: 'gold' as const,
          },
          {
            title: 'Data Selesai Diperbaiki',
            raw: analytics.dataCompletedPct,
            suffix: '%',
            display: `${analytics.dataCompletedPct}%`,
            sub: `${maskSmallCount(analytics.dataCompletedCount)} lengkap 4/4 · Dikecualikan: ${maskSmallCount(analytics.activeCompleteCount)}`,
            meaning: 'Persentase kasus yang keempat segmen datanya sudah dikonfirmasi pendamping. Kasus Aktif + 4/4 diberi tahap Selesai dan dikeluarkan dari hambatan.',
            tone: 'info' as const,
          },
          {
            title: 'Tiket Lewat Tenggat',
            raw: analytics.overdueTicketsCount,
            suffix: '',
            display: maskSmallCount(analytics.overdueTicketsCount),
            sub: `Terbuka: ${maskSmallCount(analytics.openTicketsCount)} · Mendesak: ${maskSmallCount(analytics.emergencyCount)}`,
            meaning: 'Jumlah tiket terbuka yang tanggal batas waktunya telah terlewati berdasarkan Mesin Waktu.',
            tone: analytics.overdueTicketsCount > 0 ? ('danger' as const) : ('success' as const),
          },
        ].map((kpi) => (
          <button
            key={kpi.title}
            type="button"
            onClick={() =>
              openDetail({
                title: kpi.title,
                subtitle: `${districtLabel} · ${stageLabel}`,
                status: kpi.display,
                statusTone: kpi.tone,
                meaning: `${kpi.meaning} Pelanggaran privasi data: 0.`,
                nextStep: 'Geser Mesin Waktu atau selesaikan tiket di Ruang Pendamping untuk melihat perubahan.',
                responsible: 'Koordinator Wilayah',
                deadline: `Data per ${formatDateId(currentDate)}`,
                history: [
                  {
                    date: formatDateId(currentDate),
                    text: `Dihitung dari ${maskSmallCount(analytics.totalPatients)} kasus anonim terfilter.`,
                  },
                ],
              })
            }
            className="cmd-card p-5 text-left flex flex-col gap-1.5 cursor-pointer hover:border-gold"
          >
            <span className="font-semibold text-surface-muted dark:text-sky-glow">
              {kpi.title}
            </span>
            <span className="font-display text-display-stat text-primary dark:text-white tabular-nums">
              {kpi.display === '<5' ? (
                '<5'
              ) : (
                <AnimatedNumber value={kpi.raw} suffix={kpi.suffix} />
              )}
            </span>
            <span className="text-surface-muted dark:text-slate-200">{kpi.sub}</span>
          </button>
        ))}
      </section>

      {/* Animated Case Flow (slows at blocked stage; click filters entire page) */}
      <AnimatedCaseFlow
        bars={analytics.bars}
        topStage={analytics.topStage}
        selectedStage={stageFilter}
        onSelectStage={handleToggleStage}
      />

      {/* Interactive Bar Chart + Fokus Tugas Bulan Ini */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 cmd-card p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-6 h-6 text-gold" aria-hidden="true" />
            <div>
              <h2 className="font-headline text-headline-md text-primary dark:text-white">
                Sebaran Hambatan per Tahap (Tanpa Selesai)
              </h2>
              <p className="text-surface-muted dark:text-slate-200">
                Ketuk batang mana saja untuk menyaring seluruh halaman. Kasus Aktif
                dengan data lengkap 4/4 tidak dihitung sebagai hambatan.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {analytics.bars.map((bar) => {
              const widthPct =
                bar.rawCount === 0
                  ? 0
                  : Math.max(8, Math.round((bar.rawCount / maxBar) * 100));
              const active = stageFilter === bar.key;
              const isTop = bar.key === analytics.topStage;
              return (
                <button
                  key={bar.key}
                  type="button"
                  onClick={() => handleToggleStage(bar.key)}
                  className={`p-3 rounded-xl text-left flex flex-col gap-2 cursor-pointer border-2 transition-all ${
                    active
                      ? 'border-gold bg-surface-warm dark:bg-amber-950/45'
                      : 'cmd-subsurface border-transparent hover:border-sky-glow/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-primary dark:text-white">
                      {bar.label}
                    </span>
                    <span className="font-headline text-headline-sm text-primary dark:text-gold tabular-nums">
                      {bar.displayCount} kasus
                    </span>
                  </div>
                  <div className="w-full h-5 rounded-full bg-surface-container dark:bg-[#041438] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isTop
                          ? 'bg-gradient-to-r from-gold to-dark-gold'
                          : 'bg-gradient-to-r from-sky-glow to-blue'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-4 cmd-card-warm p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <span className="font-semibold text-secondary-dark dark:text-gold">
              Fokus Tugas Bulan Ini
            </span>
            <h2 className="font-headline text-headline-md text-on-surface-warm dark:text-white">
              {analytics.topStage
                ? BOTTLENECK_LABELS[analytics.topStage]
                : 'Semua hambatan tertangani'}
            </h2>
            <p className="text-on-surface-warm dark:text-amber-100 leading-relaxed">
              {analytics.topStage
                ? `Tahap ini memiliki hambatan aktif terbanyak di ${districtLabel} (tidak termasuk kasus Aktif 4/4 yang sudah Selesai).`
                : `Tidak ada kasus yang tertahan pada tahap hambatan aktif di ${districtLabel}.`}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            {analytics.topStage && (
              <button
                type="button"
                onClick={() => setStageFilter(analytics.topStage!)}
                className="min-h-[48px] w-full cmd-btn-gold cursor-pointer"
              >
                Saring Tahap Terpadat
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('ruang-pendamping')}
              className="min-h-[48px] w-full rounded-md border border-primary dark:border-gold text-primary dark:text-gold font-semibold cursor-pointer"
            >
              Buka Ruang Pendamping
            </button>
          </div>
        </section>
      </div>

      {/* Tren Bulanan SVG Line Chart */}
      <section className="cmd-card p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-6 h-6 text-sky-glow" aria-hidden="true" />
            <div>
              <h2 className="font-headline text-headline-md text-primary dark:text-white">
                Tren Bulanan
              </h2>
              <p className="text-surface-muted dark:text-slate-200">
                Ujung kanan grafik selalu mengikuti persentase langsung saat ini.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-2 font-semibold text-primary dark:text-sky-glow">
              <span className="w-4 h-1.5 rounded-full bg-sky-glow inline-block" />
              Tahu sebelum berobat
            </span>
            <span className="inline-flex items-center gap-2 font-semibold text-secondary-dark dark:text-gold">
              <span className="w-4 h-1.5 rounded-full bg-gold inline-block" />
              Data selesai diperbaiki
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full max-w-3xl h-auto mx-auto"
            role="img"
            aria-label="Grafik tren bulanan persentase tahu sebelum berobat dan data selesai diperbaiki"
          >
            {[0, 25, 50, 75, 100].map((val) => {
              const y = padY + (1 - val / 100) * innerH;
              return (
                <g key={val}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={chartW - padX}
                    y2={y}
                    stroke="rgba(148,163,184,0.25)"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={8}
                    y={y + 5}
                    fill="currentColor"
                    className="text-surface-muted dark:text-slate-300"
                    fontSize="12"
                  >
                    {val}%
                  </text>
                </g>
              );
            })}
            <polyline
              fill="none"
              stroke="#38BDF8"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={tahuPoints}
            />
            <polyline
              fill="none"
              stroke="#EDB104"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={perbaikanPoints}
            />
            {analytics.monthlyTrend.map((m, i) => {
              const x =
                padX +
                (i / Math.max(1, analytics.monthlyTrend.length - 1)) * innerW;
              return (
                <text
                  key={m.label}
                  x={x}
                  y={chartH - 4}
                  textAnchor="middle"
                  fill="currentColor"
                  className="text-surface-muted dark:text-slate-200"
                  fontSize="12"
                >
                  {m.label}
                </text>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Anonymous Case Code Table (Zero Nicknames!) */}
      <section className="cmd-card p-6 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-headline-md text-primary dark:text-white">
              Daftar Kode Kasus Anonim ({maskSmallCount(filteredCases.length)} dari{' '}
              {patients.length})
            </h2>
            <p className="text-surface-muted dark:text-slate-200">
              Privasi terlindungi: tidak ada nama panggilan, NIK, atau diagnosis.
              Ketuk baris untuk rincian anonim.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative flex items-center">
              <Search
                className="w-5 h-5 absolute left-3 text-surface-muted dark:text-slate-300 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari kode kasus atau wilayah"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode (contoh K-001)..."
                className="min-h-[48px] pl-10 pr-3 rounded-md border border-outline dark:border-sky-glow/30 bg-surface dark:bg-deep-space text-on-surface dark:text-white"
              />
            </div>

            <div className="relative flex items-center gap-1.5">
              <ArrowUpDown className="w-5 h-5 text-sky-glow shrink-0" aria-hidden="true" />
              <select
                aria-label="Urutkan kasus anonim"
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 bg-surface dark:bg-deep-space text-on-surface dark:text-white font-medium"
              >
                <option value="risk">Urut: Kelompok risiko</option>
                <option value="visit">Urut: Terapi terdekat</option>
                <option value="inactive">Urut: Lama nonaktif</option>
                <option value="code">Urut: Kode kasus</option>
              </select>
            </div>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[780px] text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-outline-variant dark:border-sky-glow/25 text-primary dark:text-sky-glow">
                <th className="py-3 px-3">Kode Kasus</th>
                <th className="py-3 px-3">Wilayah</th>
                <th className="py-3 px-3">Risiko</th>
                <th className="py-3 px-3">Status Jaminan</th>
                <th className="py-3 px-3">Status Tiket</th>
                <th className="py-3 px-3">Tahap</th>
                <th className="py-3 px-3">Nonaktif</th>
                <th className="py-3 px-3">Urgensi</th>
              </tr>
            </thead>
            <tbody>
              {filteredCases.map((pt) => {
                const effStage = getEffectiveStage(pt);
                const daysLeft = diffDays(currentDate, pt.nextVisitDate);
                const urgency = getUrgencyLabel(daysLeft);
                const ptTicket = getTicketForPatient(pt.id);
                const inactiveText =
                  pt.status === 'aktif' || pt.status === 'pulih'
                    ? '-'
                    : formatInactiveDurationId(
                        pt.inactiveSince,
                        currentDate,
                        pt.inactiveUnknown
                      );
                return (
                  <tr
                    key={pt.id}
                    onClick={() =>
                      openDetail({
                        title: `Kasus Anonim ${pt.caseCode}`,
                        subtitle: `${pt.district} · Kelompok ${RISK_GROUP_INFO[pt.group].label}`,
                        status: `Jaminan: ${getInsuranceStatusLabel(pt.status)} · Tiket: ${getTicketStatusLabel(ptTicket?.status)}`,
                        statusTone:
                          pt.status === 'aktif'
                            ? 'success'
                            : pt.status === 'nonaktif'
                              ? 'danger'
                              : 'gold',
                        meaning: `Risiko ${RISK_GROUP_INFO[pt.group].label} (${RISK_GROUP_INFO[pt.group].essayDefinition}). Tahap saat ini: ${BOTTLENECK_LABELS[effStage]}. Lama nonaktif: ${inactiveText}. Data lengkap: ${
                          pt.dataTasks.filter((t) => t.companionConfirmed).length
                        }/4.`,
                        nextStep:
                          effStage === 'selesai'
                            ? 'Kasus selesai dan tidak dihitung sebagai hambatan aktif.'
                            : 'Tindak lanjuti melalui Ruang Pendamping tanpa mengungkap identitas pada ringkasan wilayah.',
                        responsible: 'Tim Pendamping Wilayah',
                        deadline: `${formatDateId(pt.nextVisitDate)} (${formatDaysShortLabelId(daysLeft)})`,
                        history: [
                          {
                            date: formatDateId(pt.lastCheckedDate),
                            text: 'Pemeriksaan terakhir tercatat (ringkasan anonim).',
                          },
                        ],
                      })
                    }
                    className="border-b border-outline-variant/60 dark:border-white/10 hover:bg-surface-container/60 dark:hover:bg-blue/25 cursor-pointer"
                  >
                    <td className="py-3 px-3 font-semibold text-primary dark:text-white tabular-nums">
                      {pt.caseCode}
                    </td>
                    <td className="py-3 px-3">{pt.district}</td>
                    <td className="py-3 px-3 font-medium">
                      {RISK_GROUP_INFO[pt.group].label}
                    </td>
                    <td className="py-3 px-3">
                      {getInsuranceStatusLabel(pt.status)}
                    </td>
                    <td className="py-3 px-3">
                      {getTicketStatusLabel(ptTicket?.status)}
                    </td>
                    <td className="py-3 px-3">{BOTTLENECK_LABELS[effStage]}</td>
                    <td className="py-3 px-3 tabular-nums">{inactiveText}</td>
                    <td className="py-3 px-3 tabular-nums">{urgency.label}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* CSV Export Modal */}
      <ConfirmDialog
        open={exportOpen}
        titleId="export-csv-title"
        title="Unduh Ringkasan CSV"
        icon={<ShieldCheck className="w-6 h-6" aria-hidden="true" />}
        onClose={() => setExportOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setExportOpen(false)}
              className="min-h-[48px] px-5 py-2.5 rounded-md border border-outline text-primary font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="min-h-[48px] px-6 py-2.5 cmd-btn-gold inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-5 h-5" aria-hidden="true" />
              <span>Unduh CSV Sekarang</span>
            </button>
          </>
        }
      >
        <p className="text-on-surface leading-relaxed">
          File CSV memuat indikator wilayah <strong>{districtLabel}</strong> dan
          filter <strong>{stageLabel}</strong> per{' '}
          <strong>{formatDateId(currentDate)}</strong> dengan kode kasus anonim
          (tanpa nama panggilan maupun identitas pasien). Seluruh hitungan 1–4
          otomatis disamarkan sebagai <strong>&lt;5</strong>.
        </p>
      </ConfirmDialog>
    </div>
  );
};
