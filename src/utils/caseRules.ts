import {
  PatientRecord,
  RiskGroup,
  RouteEvaluation,
  RouteId,
  ShieldVisualState,
  TicketRecord,
  TicketStatus,
  UserRole,
} from '../types';
import {
  diffDays,
  formatDecimalId,
  formatInactiveDurationId,
  inactiveMonthsOrNull,
} from './dateUtils';

export const RISK_GROUP_INFO: Record<
  RiskGroup,
  { label: string; essayDefinition: string; recurrenceLabel: string }
> = {
  merah: {
    label: 'Merah',
    essayDefinition: 'Terapi rutin yang tidak boleh terputus',
    recurrenceLabel: '2 kali seminggu',
  },
  kuning: {
    label: 'Kuning',
    essayDefinition: 'Kontrol berkala',
    recurrenceLabel: 'Bulanan',
  },
  hijau: {
    label: 'Hijau',
    essayDefinition: 'Tanpa terapi rutin',
    recurrenceLabel: 'Sesuai kebutuhan',
  },
};

export function getUrgencyLabel(daysUntilVisit: number): {
  label: string;
  tone: 'danger' | 'warning' | 'info';
} {
  if (daysUntilVisit < 0) {
    return {
      label: `Lewat jadwal (${Math.abs(daysUntilVisit)} hari)`,
      tone: 'danger',
    };
  }
  if (daysUntilVisit < 3) {
    return { label: 'Mendesak (<3 hari)', tone: 'danger' };
  }
  if (daysUntilVisit <= 7) {
    return { label: `Segera (${daysUntilVisit} hari)`, tone: 'warning' };
  }
  return { label: `Terjadwal (${daysUntilVisit} hari)`, tone: 'info' };
}

export function getInsuranceStatusLabel(status: PatientRecord['status']): string {
  switch (status) {
    case 'aktif':
      return 'Aktif';
    case 'nonaktif':
      return 'Nonaktif';
    case 'pulih':
      return 'Pulih';
    case 'belum_cek':
      return 'Belum cek';
  }
}

export function getTicketStatusLabel(status?: TicketStatus): string {
  if (!status) return 'Tidak ada tiket';
  switch (status) {
    case 'terbuka':
      return 'Terbuka';
    case 'diproses':
      return 'Diproses';
    case 'ditutup_disetujui':
      return 'Ditutup · Disetujui';
    case 'ditutup_ditolak':
      return 'Ditutup · Ditolak';
  }
}

/** Consistent visual shield state derived from canonical insurance + ticket state */
export function getShieldVisualState(
  patient: PatientRecord,
  ticket?: TicketRecord
): ShieldVisualState {
  if (patient.status === 'aktif') return 'aktif';
  if (patient.status === 'pulih') return 'pulih';
  if (
    patient.status === 'nonaktif' &&
    ticket &&
    ticket.status === 'diproses'
  ) {
    return 'diproses';
  }
  return 'nonaktif';
}

export function isTicketClosed(ticket?: TicketRecord): boolean {
  if (!ticket) return false;
  return (
    ticket.status === 'ditutup_disetujui' ||
    ticket.status === 'ditutup_ditolak'
  );
}

/** Check whether approval can be recorded by Koordinator */
export function getApprovalReadiness(ticket?: TicketRecord): {
  ready: boolean;
  missing: string[];
} {
  if (!ticket) {
    return { ready: false, missing: ['Tiket belum tersedia.'] };
  }
  const missing: string[] = [];
  const unchecked = ticket.checklist.filter((c) => !c.checked);
  unchecked.forEach((item) => {
    missing.push(`Dokumen belum dicentang: ${item.label}`);
  });
  const stageReady =
    ticket.currentStage === 'Usulkan' || ticket.currentStage === 'Selesaikan';
  if (!stageReady) {
    missing.push(
      `Tahap 3 ("Usulkan") belum selesai (saat ini: ${ticket.currentStage}).`
    );
  }
  return { ready: missing.length === 0, missing };
}

export function getActorLabel(
  role: UserRole,
  patientNickname: string,
  companion: string
): string {
  if (role === 'pasien') return `${patientNickname} (Pasien)`;
  if (role === 'pendamping') return `${companion} (Pendamping)`;
  return 'Koordinator (Koordinator)';
}

export function evaluateRoutes(
  patient: PatientRecord,
  currentDate: string,
  ticket?: TicketRecord
): {
  routes: RouteEvaluation[];
  inactiveMonths: number | null;
  inactiveLabel: string;
  daysUntilVisit: number;
  isUrgentVisit: boolean;
  needsCompanionCheck: boolean;
  defaultActiveRoutes: RouteId[];
} {
  const inactiveMonths = inactiveMonthsOrNull(
    patient.inactiveSince,
    currentDate,
    patient.inactiveUnknown
  );
  const inactiveLabel =
    patient.status === 'aktif' || patient.status === 'pulih'
      ? 'Tidak berlaku'
      : formatInactiveDurationId(
          patient.inactiveSince,
          currentDate,
          patient.inactiveUnknown
        );

  const daysUntilVisit = diffDays(currentDate, patient.nextVisitDate);
  const isUrgentVisit = daysUntilVisit < 3;
  const routeARejected = ticket?.routeARejected ?? false;
  const isApproved = ticket?.status === 'ditutup_disetujui';
  const reactivationUnknown = patient.reactivationHistory === 'tidak_tahu';
  const unknownData =
    Boolean(patient.inactiveUnknown) ||
    Boolean(ticket?.needsCompanionCheck) ||
    reactivationUnknown;

  const isNonaktifNeedingCheck =
    patient.status === 'nonaktif' && unknownData && !isApproved && !routeARejected;

  // Special Case: Unknown inactive date or unknown reactivation history -> NEVER assume 0 months!
  if (isNonaktifNeedingCheck) {
    const defaultActiveRoutes: RouteId[] = isUrgentVisit ? ['B', 'D'] : ['B'];
    const routes: RouteEvaluation[] = [
      {
        id: 'A',
        title: 'Reaktivasi',
        description: 'Mengajukan pengaktifan kembali kepesertaan yang terhenti sementara.',
        eligible: false,
        active: false,
        statusLabel: 'Perlu diperiksa pendamping',
        reason:
          'Tanggal mulai nonaktif atau riwayat reaktivasi belum diketahui. Aplikasi tidak menganggap 0 bulan — pendamping harus memverifikasi terlebih dahulu.',
      },
      {
        id: 'B',
        title: 'Perbaikan data',
        description: 'Menyelaraskan data kependudukan keluarga agar status tidak terputus lagi.',
        eligible: true,
        active: true,
        statusLabel: 'Perlu diperiksa pendamping',
        reason:
          'Aktif untuk membantu verifikasi data keluarga dan tanggal mulai nonaktif bersama pendamping.',
      },
      {
        id: 'C',
        title: 'Jaminan lain',
        description: 'Menyiapkan alternatif skema bantuan daerah atau perlindungan lain.',
        eligible: false,
        active: false,
        statusLabel: 'Perlu diperiksa pendamping',
        reason:
          'Menunggu pemeriksaan pendamping atas lama nonaktif dan riwayat reaktivasi sebelum membuka Jalur C.',
      },
      {
        id: 'D',
        title: 'Darurat',
        description: 'Koordinasi cepat dengan petugas fasilitas kesehatan bila terapi mendesak.',
        eligible: isUrgentVisit,
        active: isUrgentVisit,
        statusLabel: isUrgentVisit ? 'Aktif Mendesak' : 'Siaga',
        reason: isUrgentVisit
          ? `Aktif karena jadwal berobat ${
              daysUntilVisit < 0
                ? `sudah lewat ${Math.abs(daysUntilVisit)} hari`
                : daysUntilVisit === 0
                  ? 'hari ini'
                  : `tinggal ${daysUntilVisit} hari`
            }. Tetap berangkat ke fasilitas kesehatan.`
          : `Siaga: aktif otomatis jika jadwal berobat kurang dari 3 hari lagi (saat ini ${daysUntilVisit} hari).`,
      },
    ];
    return {
      routes,
      inactiveMonths: null,
      inactiveLabel,
      daysUntilVisit,
      isUrgentVisit,
      needsCompanionCheck: true,
      defaultActiveRoutes,
    };
  }

  // Special Case: Approved ticket (ditutup_disetujui)
  if (isApproved) {
    const defaultActiveRoutes: RouteId[] = ['B'];
    const routes: RouteEvaluation[] = [
      {
        id: 'A',
        title: 'Reaktivasi',
        description: 'Mengajukan pengaktifan kembali kepesertaan yang terhenti sementara.',
        eligible: true,
        active: false,
        statusLabel: 'Selesai',
        reason:
          'Pengajuan telah disetujui pada simulasi keputusan. Tahap pengaktifan kembali selesai.',
      },
      {
        id: 'B',
        title: 'Perbaikan data',
        description: 'Menyelaraskan data kependudukan keluarga agar status tidak terputus lagi.',
        eligible: true,
        active: true,
        statusLabel: 'Dilanjutkan di JAGA',
        reason:
          'Wajib dilanjutkan di JAMIN JAGA hingga pendamping mengonfirmasi seluruh 4 tugas perbaikan data.',
      },
      {
        id: 'C',
        title: 'Jaminan lain',
        description: 'Menyiapkan alternatif skema bantuan daerah atau perlindungan lain.',
        eligible: false,
        active: false,
        statusLabel: 'Tidak diperlukan',
        reason:
          'Tidak diperlukan karena pengajuan pada jalur utama telah disetujui.',
      },
      {
        id: 'D',
        title: 'Darurat',
        description: 'Koordinasi cepat dengan petugas fasilitas kesehatan bila terapi mendesak.',
        eligible: isUrgentVisit,
        active: false,
        statusLabel: isUrgentVisit ? 'Selesai / Siaga' : 'Siaga',
        reason:
          'Status jaminan telah pulih. Tetap pantau jadwal terapi dan selesaikan tugas data di JAMIN JAGA.',
      },
    ];
    return {
      routes,
      inactiveMonths,
      inactiveLabel,
      daysUntilVisit,
      isUrgentVisit,
      needsCompanionCheck: false,
      defaultActiveRoutes,
    };
  }

  const isUnderSixMonths = inactiveMonths !== null && inactiveMonths <= 6;
  const isInactiveCase = patient.status === 'nonaktif' || Boolean(ticket && !isTicketClosed(ticket));
  const eligibleA =
    isInactiveCase &&
    isUnderSixMonths &&
    !patient.everReactivated &&
    !routeARejected;

  const reasonA = routeARejected
    ? 'Jalur A sudah ditolak pada simulasi keputusan, sehingga tidak dapat diajukan ulang.'
    : patient.everReactivated
      ? 'Tidak tersedia karena pasien pernah melakukan reaktivasi sebelumnya (hanya berlaku satu kali).'
      : inactiveMonths === null
        ? patient.status === 'aktif'
          ? 'Tidak diperlukan karena status jaminan sedang aktif.'
          : 'Tidak tersedia karena tanggal mulai nonaktif belum diketahui.'
        : !isUnderSixMonths
          ? `Tidak tersedia karena status nonaktif sudah ${formatDecimalId(inactiveMonths)} bulan (melebihi batas 6 bulan).`
          : `Tersedia karena status nonaktif ${formatDecimalId(inactiveMonths)} bulan (6 bulan atau kurang) dan belum pernah reaktivasi.`;

  const eligibleB = eligibleA || (ticket?.activeRoutes.includes('B') ?? false) || patient.status !== 'aktif';
  const reasonB = eligibleA
    ? 'Wajib aktif bersama Jalur A agar data keluarga selaras dan tidak terputus kembali.'
    : 'Mendampingi pemutakhiran data keluarga agar jaminan tetap aman di bulan berikutnya.';

  // Jalur C ONLY opens when Jalur A is unavailable (nonaktif >6m or everReactivated) or rejected
  const aUnavailable =
    isInactiveCase &&
    !eligibleA &&
    inactiveMonths !== null &&
    (!isUnderSixMonths || patient.everReactivated);
  const eligibleC = routeARejected || aUnavailable;
  const reasonC = routeARejected
    ? 'Terbuka otomatis karena Jalur A ditolak pada simulasi keputusan.'
    : patient.everReactivated && isInactiveCase
      ? 'Terbuka otomatis karena pasien sudah pernah reaktivasi sehingga Jalur A tidak tersedia.'
      : inactiveMonths !== null && !isUnderSixMonths && isInactiveCase
        ? `Terbuka otomatis karena nonaktif sudah ${formatDecimalId(inactiveMonths)} bulan (melebihi batas 6 bulan).`
        : 'Cadangan: hanya terbuka bila Jalur A tidak tersedia atau ditolak.';

  const eligibleD = isUrgentVisit && patient.status !== 'aktif';
  const reasonD = eligibleD
    ? daysUntilVisit < 0
      ? `Aktif mendampingi jalur lain karena jadwal berobat telah lewat (${Math.abs(daysUntilVisit)} hari lalu). Tetap berangkat ke fasilitas kesehatan.`
      : daysUntilVisit === 0
        ? 'Aktif mendampingi jalur lain karena jadwal berobat hari ini. Tetap berangkat ke fasilitas kesehatan.'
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
      active: eligibleA || eligibleC || (ticket?.activeRoutes.includes('B') ?? false),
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
    inactiveLabel,
    daysUntilVisit,
    isUrgentVisit,
    needsCompanionCheck: false,
    defaultActiveRoutes,
  };
}
