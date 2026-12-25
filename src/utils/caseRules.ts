import { PatientRecord, RouteEvaluation, RouteId, TicketRecord } from '../types';
import { diffDays, inactiveMonthsFrom } from './dateUtils';

export function evaluateRoutes(
  patient: PatientRecord,
  currentDate: string,
  ticket?: TicketRecord
): {
  routes: RouteEvaluation[];
  inactiveMonths: number;
  daysUntilVisit: number;
  isUrgentVisit: boolean;
  defaultActiveRoutes: RouteId[];
} {
  const inactiveMonths = inactiveMonthsFrom(patient.inactiveSince, currentDate);
  const daysUntilVisit = diffDays(currentDate, patient.nextVisitDate);
  const isUrgentVisit = daysUntilVisit < 3; // under 3 days away (including today or overdue)
  const routeARejected = ticket?.routeARejected ?? false;

  const isUnderSixMonths = inactiveMonths <= 6;
  const eligibleA =
    (patient.status === 'nonaktif' ||
      patient.status === 'diproses' ||
      Boolean(ticket)) &&
    isUnderSixMonths &&
    !patient.everReactivated &&
    !routeARejected;

  const reasonA = routeARejected
    ? 'Jalur A sudah ditolak pada simulasi keputusan, sehingga tidak dapat diajukan ulang.'
    : patient.everReactivated
      ? 'Tidak tersedia karena pasien pernah melakukan reaktivasi sebelumnya (hanya berlaku satu kali).'
      : !isUnderSixMonths
        ? `Tidak tersedia karena status nonaktif sudah ${inactiveMonths} bulan (melebihi batas 6 bulan).`
        : `Tersedia karena status nonaktif ${inactiveMonths} bulan (6 bulan atau kurang) dan belum pernah reaktivasi.`;

  const eligibleB = eligibleA || (ticket?.activeRoutes.includes('B') ?? false) || patient.status !== 'aktif';
  const reasonB = eligibleA
    ? 'Wajib aktif bersama Jalur A agar data keluarga selaras dan tidak terputus kembali.'
    : 'Mendampingi pemutakhiran data keluarga agar jaminan tetap aman di bulan berikutnya.';

  const eligibleC =
    routeARejected ||
    !isUnderSixMonths ||
    patient.everReactivated;
  const reasonC = routeARejected
    ? 'Terbuka otomatis karena Jalur A ditolak pada simulasi keputusan.'
    : patient.everReactivated
      ? 'Terbuka otomatis karena pasien sudah pernah reaktivasi sehingga Jalur A tidak tersedia.'
      : !isUnderSixMonths
        ? `Terbuka otomatis karena nonaktif sudah ${inactiveMonths} bulan (melebihi batas 6 bulan).`
        : 'Cadangan: akan terbuka otomatis bila Jalur A tidak tersedia atau ditolak.';

  const eligibleD = isUrgentVisit;
  const reasonD = isUrgentVisit
    ? daysUntilVisit < 0
      ? `Aktif mendampingi jalur lain karena jadwal berobat telah lewat (${Math.abs(daysUntilVisit)} hari lalu). Tetap berangkat ke fasilitas kesehatan.`
      : `Aktif mendampingi jalur lain karena jadwal berobat tersisa ${daysUntilVisit} hari (kurang dari 3 hari).`
    : `Siaga: aktif otomatis jika jadwal berobat kurang dari 3 hari lagi (saat ini masih ${daysUntilVisit} hari).`;

  const defaultActiveRoutes: RouteId[] = [];
  if (eligibleA) {
    defaultActiveRoutes.push('A', 'B');
  } else if (eligibleC) {
    defaultActiveRoutes.push('C', 'B');
  }
  if (eligibleD && !defaultActiveRoutes.includes('D')) {
    defaultActiveRoutes.push('D');
  }

  const routes: RouteEvaluation[] = [
    {
      id: 'A',
      title: 'Reaktivasi',
      description: 'Mengajukan pengaktifan kembali kepesertaan yang terhenti sementara.',
      eligible: eligibleA,
      active: eligibleA,
      statusLabel: routeARejected
        ? 'Ditolak'
        : eligibleA
          ? 'Aktif'
          : 'Tidak tersedia',
      reason: reasonA,
    },
    {
      id: 'B',
      title: 'Perbaikan data',
      description: 'Menyelaraskan data kependudukan keluarga agar status tidak terputus lagi.',
      eligible: eligibleB,
      active: eligibleA || (ticket?.activeRoutes.includes('B') ?? false),
      statusLabel: eligibleA ? 'Aktif bersama A' : eligibleB ? 'Siap' : 'Cadangan',
      reason: reasonB,
    },
    {
      id: 'C',
      title: 'Jaminan lain',
      description: 'Menyiapkan alternatif skema bantuan daerah atau perlindungan lain.',
      eligible: eligibleC,
      active: eligibleC,
      statusLabel: eligibleC ? 'Aktif' : 'Cadangan',
      reason: reasonC,
    },
    {
      id: 'D',
      title: 'Darurat',
      description: 'Koordinasi cepat dengan petugas fasilitas kesehatan bila terapi mendesak.',
      eligible: eligibleD,
      active: eligibleD,
      statusLabel: eligibleD ? 'Aktif Mendesak' : 'Siaga',
      reason: reasonD,
    },
  ];

  return {
    routes,
    inactiveMonths,
    daysUntilVisit,
    isUrgentVisit,
    defaultActiveRoutes,
  };
}
