import {
  BottleneckStageKey,
  DistrictKey,
  PatientRecord,
  TicketRecord,
} from '../types';
import { diffDays } from './dateUtils';

export function maskSmallCount(count: number): string {
  if (count > 0 && count < 5) return '<5';
  return String(count);
}

export const BOTTLENECK_LABELS: Record<BottleneckStageKey, string> = {
  faskes: 'Surat fasilitas kesehatan',
  kelurahan: 'Surat kelurahan atau Dinsos',
  keputusan: 'Menunggu keputusan',
  perbaikan: 'Perbaikan data',
  jaminan: 'Jaminan lain',
};

export interface AnalyticsSnapshot {
  totalPatients: number;
  knownBeforeVisitPct: number;
  knownCount: number;
  medianDaysToResolution: number;
  dataCompletedPct: number;
  dataCompletedCount: number;
  dataViolations: number;
  openTicketsCount: number;
  overdueTicketsCount: number;
  emergencyCount: number;
  bars: {
    key: BottleneckStageKey;
    label: string;
    rawCount: number;
    displayCount: string;
  }[];
  topStage: BottleneckStageKey;
  statusCounts: {
    aktif: number;
    nonaktif: number;
    diproses: number;
    pulih: number;
    belum_cek: number;
  };
  monthlyTrend: {
    label: string;
    tahuPct: number;
    perbaikanPct: number;
  }[];
}

export function computeAnalytics(
  patients: PatientRecord[],
  tickets: TicketRecord[],
  currentDate: string,
  districtFilter: DistrictKey | 'semua',
  stageFilter: BottleneckStageKey | 'semua'
): AnalyticsSnapshot {
  const scopedPatients = patients.filter((p) => {
    if (districtFilter !== 'semua' && p.district !== districtFilter) return false;
    if (stageFilter !== 'semua' && p.bottleneckStage !== stageFilter) return false;
    return true;
  });

  const scopedPatientIds = new Set(scopedPatients.map((p) => p.id));
  const scopedTickets = tickets.filter((t) => scopedPatientIds.has(t.patientId));

  const totalPatients = scopedPatients.length;
  const knownCount = scopedPatients.filter(
    (p) => p.status !== 'belum_cek'
  ).length;
  const knownBeforeVisitPct =
    totalPatients > 0 ? Math.round((knownCount / totalPatients) * 100) : 0;

  const dataCompletedCount = scopedPatients.filter((p) =>
    p.dataTasks.every((t) => t.companionConfirmed)
  ).length;
  const dataCompletedPct =
    totalPatients > 0
      ? Math.round((dataCompletedCount / totalPatients) * 100)
      : 0;

  const statusCounts = {
    aktif: scopedPatients.filter((p) => p.status === 'aktif').length,
    nonaktif: scopedPatients.filter((p) => p.status === 'nonaktif').length,
    diproses: scopedPatients.filter((p) => p.status === 'diproses').length,
    pulih: scopedPatients.filter((p) => p.status === 'pulih').length,
    belum_cek: scopedPatients.filter((p) => p.status === 'belum_cek').length,
  };

  // Median days from ticket createdAt to decision date or currentDate
  const durations = scopedTickets
    .map((t) => {
      const end = t.decision?.decidedAt ?? currentDate;
      return Math.max(1, diffDays(t.createdAt, end));
    })
    .sort((a, b) => a - b);

  let medianDaysToResolution = 0;
  if (durations.length > 0) {
    const mid = Math.floor(durations.length / 2);
    medianDaysToResolution =
      durations.length % 2 === 0
        ? Math.round((durations[mid - 1] + durations[mid]) / 2)
        : durations[mid];
  }

  const openTickets = scopedTickets.filter(
    (t) => t.status === 'terbuka' || t.status === 'diproses'
  );
  const overdueTicketsCount = openTickets.filter(
    (t) => diffDays(currentDate, t.deadline) < 0
  ).length;
  const emergencyCount = scopedPatients.filter(
    (p) => diffDays(currentDate, p.nextVisitDate) < 3
  ).length;

  // Compute stage counts across all district-filtered patients so clicking a bar highlights clearly
  const districtPatients = patients.filter(
    (p) => districtFilter === 'semua' || p.district === districtFilter
  );
  const stageKeys: BottleneckStageKey[] = [
    'faskes',
    'kelurahan',
    'keputusan',
    'perbaikan',
    'jaminan',
  ];

  const bars = stageKeys.map((key) => {
    const rawCount = districtPatients.filter((p) => p.bottleneckStage === key).length;
    return {
      key,
      label: BOTTLENECK_LABELS[key],
      rawCount,
      displayCount: maskSmallCount(rawCount),
    };
  });

  const sortedBars = [...bars].sort((a, b) => b.rawCount - a.rawCount);
  const topStage = sortedBars[0]?.key ?? 'kelurahan';

  // Derive 6-month trend curve ending at current live percentages
  const baseOffsets = [
    { label: 'Okt', dk: -14, dp: -16 },
    { label: 'Nov', dk: -11, dp: -12 },
    { label: 'Des', dk: -8, dp: -9 },
    { label: 'Jan', dk: -5, dp: -6 },
    { label: 'Feb', dk: -2, dp: -3 },
    { label: 'Saat ini', dk: 0, dp: 0 },
  ];

  const monthlyTrend = baseOffsets.map((step) => ({
    label: step.label,
    tahuPct: Math.max(0, Math.min(100, knownBeforeVisitPct + step.dk)),
    perbaikanPct: Math.max(0, Math.min(100, dataCompletedPct + step.dp)),
  }));

  return {
    totalPatients,
    knownBeforeVisitPct,
    knownCount,
    medianDaysToResolution,
    dataCompletedPct,
    dataCompletedCount,
    dataViolations: 0,
    openTicketsCount: openTickets.length,
    overdueTicketsCount,
    emergencyCount,
    bars,
    topStage,
    statusCounts,
    monthlyTrend,
  };
}

export function downloadAnalyticsCsv(
  analytics: AnalyticsSnapshot,
  districtLabel: string,
  stageLabel: string,
  currentDateLabel: string
) {
  const rows: string[][] = [
    ['Laporan', 'Ringkasan Peta Hambatan - JAMIN (Prototipe Ilustrasi)'],
    ['Tanggal Simulasi', currentDateLabel],
    ['Wilayah', districtLabel],
    ['Filter Tahap', stageLabel],
    ['Catatan Privasi', 'Tanpa identitas pasien. Jumlah di bawah 5 disamarkan sebagai <5.'],
    [''],
    ['Indikator', 'Nilai'],
    ['Total Pasien (Terfilter)', maskSmallCount(analytics.totalPatients)],
    ['Tahu sebelum berobat (%)', `${analytics.knownBeforeVisitPct}%`],
    ['Median menuju kepastian', `${analytics.medianDaysToResolution} hari`],
    ['Data selesai diperbaiki (%)', `${analytics.dataCompletedPct}%`],
    ['Tiket terbuka', maskSmallCount(analytics.openTicketsCount)],
    ['Tiket lewat tenggat', maskSmallCount(analytics.overdueTicketsCount)],
    ['Pelanggaran data', '0'],
    [''],
    ['Tahap Hambatan', 'Jumlah Kasus'],
    ...analytics.bars.map((b) => [b.label, b.displayCount]),
    [''],
    ['Bulan', 'Tahu sebelum berobat (%)', 'Data selesai diperbaiki (%)'],
    ...analytics.monthlyTrend.map((m) => [
      m.label,
      `${m.tahuPct}%`,
      `${m.perbaikanPct}%`,
    ]),
  ];

  const csv = rows
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'jamin-peta-hambatan.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
