import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  Download,
  Filter,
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
  maskSmallCount,
} from '../utils/analytics';
import { AnimatedCaseFlow } from '../components/AnimatedCaseFlow';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { diffDays, formatDateId, inactiveMonthsFrom } from '../utils/dateUtils';

interface PetaHambatanPageProps {
  onNavigate: (route: PageRoute) => void;
}

const DISTRICTS: (DistrictKey | 'semua')[] = [
  'semua',
  'Kecamatan 1',
  'Kecamatan 2',
  'Kecamatan 3',
];

type SortKey = 'name' | 'visit' | 'inactive' | 'risk';

const RISK_ORDER: Record<PatientRecord['group'], number> = {
  merah: 0,
  kuning: 1,
  hijau: 2,
};

export const PetaHambatanPage: React.FC<PetaHambatanPageProps> = ({
  onNavigate,
}) => {
  const {
    patients,
    tickets,
    currentDate,
    selectActivePatient,
    openDetail,
  } = useJamin();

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

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients
      .filter((p) => {
        if (district !== 'semua' && p.district !== district) return false;
        if (stageFilter !== 'semua' && p.bottleneckStage !== stageFilter) return false;
        if (
          q &&
          !p.nickname.toLowerCase().includes(q) &&
          !p.companion.toLowerCase().includes(q) &&
          !p.district.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortKey === 'name') return a.nickname.localeCompare(b.nickname, 'id');
        if (sortKey === 'visit') {
          return diffDays(currentDate, a.nextVisitDate) - diffDays(currentDate, b.nextVisitDate);
        }
        if (sortKey === 'inactive') {
          return (
            inactiveMonthsFrom(b.inactiveSince, currentDate) -
            inactiveMonthsFrom(a.inactiveSince, currentDate)
          );
        }
        return RISK_ORDER[a.group] - RISK_ORDER[b.group];
      });
  }, [patients, district, stageFilter, search, sortKey, currentDate]);

  const maxBar = Math.max(1, ...analytics.bars.map((b) => b.rawCount));

  const districtLabel = district === 'semua' ? 'Semua Wilayah' : district;
  const stageLabel =
    stageFilter === 'semua' ? 'Semua Tahap' : BOTTLENECK_LABELS[stageFilter];

  const handleDownloadCsv = () => {
    downloadAnalyticsCsv(
      analytics,
      districtLabel,
      stageLabel,
      formatDateId(currentDate)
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
    const x = padX + (idx / Math.max(1, analytics.monthlyTrend.length - 1)) * innerW;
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
              Analitik Langsung · 24 Pasien Ilustrasi
            </span>
            <h1 className="font-display text-display-md text-primary dark:text-white">
              Peta Hambatan
            </h1>
            <p className="text-surface-muted dark:text-slate-200 max-w-2xl">
              Seluruh angka dan grafik dihitung langsung dari data 24 pasien dan
              tiket. Jumlah antara 1 sampai 4 otomatis disamarkan sebagai{' '}
              <strong>&lt;5</strong>.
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
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: 'Tahu Sebelum Berobat',
            raw: analytics.knownBeforeVisitPct,
            suffix: '%',
            display: `${analytics.knownBeforeVisitPct}%`,
            sub: `${maskSmallCount(analytics.knownCount)} dari ${maskSmallCount(analytics.totalPatients)} pasien`,
            meaning: 'Proporsi pasien terfilter yang statusnya sudah diketahui sebelum kontrol.',
            tone: 'success' as const,
          },
          {
            title: 'Median Menuju Kepastian',
            raw: analytics.medianDaysToResolution,
            suffix: ' hari',
            display: `${analytics.medianDaysToResolution} hari`,
            sub: 'Dari tiket dibuat hingga keputusan/hari ini',
            meaning: 'Nilai tengah lama penyelesaian tiket pendampingan yang aktif pada filter ini.',
            tone: 'gold' as const,
          },
          {
            title: 'Data Selesai Diperbaiki',
            raw: analytics.dataCompletedPct,
            suffix: '%',
            display: `${analytics.dataCompletedPct}%`,
            sub: `${maskSmallCount(analytics.dataCompletedCount)} pasien lengkap 4/4`,
            meaning: 'Persentase pasien yang keempat segmen datanya sudah dikonfirmasi pendamping.',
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
                    text: `Dihitung dari ${analytics.totalPatients} pasien terfilter.`,
                  },
                ],
              })
            }
            className="cmd-card p-5 text-left flex flex-col gap-1.5 cursor-pointer hover:border-gold"
          >
            <span className="font-semibold text-surface-muted dark:text-sky-glow">
              {kpi.title}
            </span>
            <span className="font-display text-display-md text-primary dark:text-white tabular-nums">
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

      {/* Interactive Bar Chart + Tugas Bulan Ini */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 cmd-card p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-6 h-6 text-gold" aria-hidden="true" />
            <div>
              <h2 className="font-headline text-headline-md text-primary dark:text-white">
                Sebaran Hambatan per Tahap
              </h2>
              <p className="text-surface-muted dark:text-slate-200">
                Ketuk batang mana saja untuk menyaring seluruh halaman.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {analytics.bars.map((bar) => {
              const widthPct = Math.max(8, Math.round((bar.rawCount / maxBar) * 100));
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
              {BOTTLENECK_LABELS[analytics.topStage]}
            </h2>
            <p className="text-on-surface-warm dark:text-amber-100 leading-relaxed">
              Tahap ini memiliki hambatan terbanyak di {districtLabel}. Koordinasikan
              bersama pendamping untuk mempercepat verifikasi tanpa meminta data sensitif.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setStageFilter(analytics.topStage)}
              className="min-h-[48px] w-full cmd-btn-gold cursor-pointer"
            >
              Saring Tahap Terpadat
            </button>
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
              const x = padX + (i / Math.max(1, analytics.monthlyTrend.length - 1)) * innerW;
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

      {/* Searchable, Filterable, Sortable Table of 24 Fictional Patients */}
      <section className="cmd-card p-6 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-headline-md text-primary dark:text-white">
              Daftar Pasien Ilustrasi ({filteredPatients.length} dari {patients.length})
            </h2>
            <p className="text-surface-muted dark:text-slate-200">
              Hanya nama panggilan — tanpa NIK atau diagnosis. Ketuk baris untuk rincian lengkap.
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
                aria-label="Cari pasien atau pendamping"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari panggilan / kader..."
                className="min-h-[48px] pl-10 pr-3 rounded-md border border-outline dark:border-sky-glow/30 bg-surface dark:bg-deep-space text-on-surface dark:text-white"
              />
            </div>

            <div className="relative flex items-center gap-1.5">
              <ArrowUpDown className="w-5 h-5 text-sky-glow shrink-0" aria-hidden="true" />
              <select
                aria-label="Urutkan pasien"
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                className="min-h-[48px] px-3 rounded-md border border-outline dark:border-sky-glow/30 bg-surface dark:bg-deep-space text-on-surface dark:text-white font-medium"
              >
                <option value="risk">Urut: Risiko</option>
                <option value="visit">Urut: Kontrol terdekat</option>
                <option value="inactive">Urut: Lama nonaktif</option>
                <option value="name">Urut: Nama A–Z</option>
              </select>
            </div>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[720px] text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-outline-variant dark:border-sky-glow/25 text-primary dark:text-sky-glow">
                <th className="py-3 px-3">Panggilan</th>
                <th className="py-3 px-3">Wilayah</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Tahap</th>
                <th className="py-3 px-3">Nonaktif</th>
                <th className="py-3 px-3">Kontrol</th>
                <th className="py-3 px-3">Pendamping</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map((pt) => {
                const daysLeft = diffDays(currentDate, pt.nextVisitDate);
                const inactiveMo = inactiveMonthsFrom(pt.inactiveSince, currentDate);
                return (
                  <tr
                    key={pt.id}
                    onClick={() => {
                      selectActivePatient(pt.id);
                      openDetail({
                        title: pt.nickname,
                        subtitle: `${pt.district} · Kelompok ${pt.group.toUpperCase()}`,
                        status: pt.status.replace('_', ' '),
                        statusTone:
                          pt.status === 'aktif'
                            ? 'success'
                            : pt.status === 'nonaktif'
                              ? 'danger'
                              : 'gold',
                        meaning: `Tahap hambatan: ${BOTTLENECK_LABELS[pt.bottleneckStage]}. Pernah reaktivasi: ${
                          pt.everReactivated ? 'Ya' : 'Belum'
                        }. Tugas data dikonfirmasi: ${
                          pt.dataTasks.filter((t) => t.companionConfirmed).length
                        }/4.`,
                        nextStep:
                          pt.status === 'pulih'
                            ? 'Lanjutkan pemantauan di JAMIN JAGA.'
                            : pt.status === 'nonaktif' || pt.status === 'diproses'
                              ? 'Buka JAMIN URUS untuk melihat jalur pendampingan.'
                              : 'Buka JAMIN CEK untuk memperbarui status.',
                        responsible: pt.companion,
                        deadline: formatDateId(pt.nextVisitDate),
                        history: [
                          {
                            date: formatDateId(pt.lastCheckedDate),
                            text: `Pemeriksaan terakhir tercatat.`,
                          },
                        ],
                        actionLabel:
                          pt.status === 'pulih'
                            ? 'Buka JAMIN JAGA'
                            : pt.status === 'nonaktif' || pt.status === 'diproses'
                              ? 'Buka JAMIN URUS'
                              : 'Buka JAMIN CEK',
                        onAction: () =>
                          onNavigate(
                            pt.status === 'pulih'
                              ? 'jamin-jaga'
                              : pt.status === 'nonaktif' || pt.status === 'diproses'
                                ? 'jamin-urus'
                                : 'jamin-cek'
                          ),
                      });
                    }}
                    className="border-b border-outline-variant/60 dark:border-white/10 hover:bg-surface-container/60 dark:hover:bg-blue/25 cursor-pointer"
                  >
                    <td className="py-3 px-3 font-semibold text-primary dark:text-white">
                      {pt.nickname}
                    </td>
                    <td className="py-3 px-3">{pt.district}</td>
                    <td className="py-3 px-3 capitalize">
                      {pt.status.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-3">
                      {BOTTLENECK_LABELS[pt.bottleneckStage]}
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      {inactiveMo > 0 ? `${inactiveMo} bln` : '-'}
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      {formatDateId(pt.nextVisitDate)} ({daysLeft < 0 ? `lewat ${Math.abs(daysLeft)}h` : `${daysLeft}h`})
                    </td>
                    <td className="py-3 px-3">{pt.companion}</td>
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
          <strong>{formatDateId(currentDate)}</strong>. Tanpa identitas pasien,
          dan seluruh hitungan 1–4 otomatis disamarkan sebagai{' '}
          <strong>&lt;5</strong>.
        </p>
      </ConfirmDialog>
    </div>
  );
};
