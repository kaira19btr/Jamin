import {
  AlarmSchedule,
  AppNotification,
  BottleneckStageKey,
  ChatMessage,
  DataCorrectionTask,
  DistrictKey,
  FaqItem,
  InsuranceStatus,
  PatientRecord,
  RiskGroup,
  TicketRecord,
} from '../types';

function makeDataTasks(
  doneCount: number,
  confirmedCount: number,
  baseDate: string,
  companion: string
): DataCorrectionTask[] {
  const defs = [
    {
      step: 1,
      label: 'Lapor ke kelurahan',
      meaning: 'Menyampaikan perubahan atau ketidakcocokan data keluarga ke petugas kelurahan setempat.',
      responsible: `Keluarga & ${companion}`,
      deadline: '2027-03-14',
    },
    {
      step: 2,
      label: 'Bukti kondisi keluarga',
      meaning: 'Menyiapkan dokumen pendukung di rumah untuk diperlihatkan saat petugas memeriksa.',
      responsible: 'Pasien / Keluarga',
      deadline: '2027-03-18',
    },
    {
      step: 3,
      label: 'Hasil pemutakhiran',
      meaning: 'Memastikan pembaruan data keluarga sudah tercatat pada berkas pengajuan resmi.',
      responsible: companion,
      deadline: '2027-03-25',
    },
    {
      step: 4,
      label: 'Surat dokter cadangan',
      meaning: 'Menyimpan surat kontrol dari fasilitas kesehatan sebagai pegangan jika diperlukan.',
      responsible: 'Pasien / Keluarga',
      deadline: '2027-03-30',
    },
  ];

  return defs.map((d, idx) => ({
    id: `task-${d.step}`,
    step: d.step,
    label: d.label,
    meaning: d.meaning,
    responsible: d.responsible,
    deadline: d.deadline,
    patientReported: idx < doneCount,
    companionConfirmed: idx < confirmedCount,
    updatedAt: baseDate,
  }));
}

function p(
  num: number,
  nickname: string,
  district: DistrictKey,
  group: RiskGroup,
  companion: string,
  status: InsuranceStatus,
  inactiveSince: string | undefined,
  everReactivated: boolean,
  nextVisitDate: string,
  nextVisitTime: string,
  bottleneckStage: BottleneckStageKey,
  doneTasks: number,
  confirmedTasks: number
): PatientRecord {
  const id = `p-${String(num).padStart(2, '0')}`;
  const caseCode = `K-${String(num).padStart(3, '0')}`;
  const effectiveStage: BottleneckStageKey =
    status === 'aktif' && confirmedTasks === 4 ? 'selesai' : bottleneckStage;

  return {
    id,
    caseCode,
    nickname,
    district,
    group,
    companion,
    status,
    inactiveSince,
    inactiveUnknown: false,
    everReactivated,
    reactivationHistory: everReactivated ? 'pernah' : 'belum',
    nextVisitDate,
    nextVisitTime,
    visitStepToggle: false,
    visitHistory: [
      {
        id: `vh-${id}-prev`,
        date: group === 'merah' ? '2027-02-28' : '2027-02-04',
        time: nextVisitTime,
        note: group === 'merah' ? 'Sesi terapi rutin sebelumnya selesai.' : 'Kontrol berkala bulan sebelumnya selesai.',
      },
    ],
    bottleneckStage: effectiveStage,
    lastCheckedDate: status === 'belum_cek' ? '2027-02-15' : '2027-03-01',
    dataTasks: makeDataTasks(doneTasks, confirmedTasks, '2027-03-01', companion),
  };
}

/**
 * 24 fictional patients: 14 Merah (routine therapy, 2x/week), 6 Kuning (periodic check-ups, monthly), 4 Hijau (no routine therapy, as needed).
 * Every aktif + 4/4 complete patient has stage 'selesai'.
 * task-2 ("Bukti kondisi keluarga") strictly matches checklist['bukti-keluarga'] on every ticket.
 * Strictly nicknames + anonymous case codes (K-001..K-024) — NO NIK, NO diagnosis, NO PIN/OTP.
 */
export const INITIAL_PATIENTS: PatientRecord[] = [
  // 14 Merah (twice-weekly: nextVisitDate strictly <= 4 days from 2027-03-02, i.e. 2027-03-03..2027-03-06)
  p(1, 'Bu Rini', 'Kecamatan 1', 'merah', 'Dita', 'nonaktif', '2027-03-01', false, '2027-03-04', '08.00', 'kelurahan', 1, 1),
  p(2, 'Pak Hendra', 'Kecamatan 1', 'merah', 'Dita', 'nonaktif', '2026-11-10', false, '2027-03-06', '09.00', 'faskes', 1, 1),
  p(4, 'Pak Agus', 'Kecamatan 2', 'merah', 'Raka', 'nonaktif', '2026-07-01', false, '2027-03-05', '08.30', 'jaminan', 1, 0),
  p(7, 'Bu Lestari', 'Kecamatan 2', 'merah', 'Raka', 'nonaktif', '2026-12-01', false, '2027-03-03', '07.30', 'keputusan', 2, 2),
  p(9, 'Bu Nur', 'Kecamatan 1', 'merah', 'Dita', 'aktif', undefined, false, '2027-03-06', '08.00', 'selesai', 4, 4),
  p(10, 'Pak Rudi', 'Kecamatan 2', 'merah', 'Raka', 'nonaktif', '2026-10-15', false, '2027-03-05', '08.30', 'kelurahan', 1, 1),
  p(11, 'Bu Dewi', 'Kecamatan 3', 'merah', 'Salsa', 'aktif', undefined, false, '2027-03-05', '09.00', 'selesai', 4, 4),
  p(13, 'Bu Yuni', 'Kecamatan 2', 'merah', 'Raka', 'aktif', undefined, false, '2027-03-05', '08.00', 'selesai', 4, 4),
  p(14, 'Pak Slamet', 'Kecamatan 3', 'merah', 'Salsa', 'nonaktif', '2026-11-28', false, '2027-03-06', '08.00', 'keputusan', 1, 1),
  p(17, 'Bu Sri', 'Kecamatan 3', 'merah', 'Salsa', 'pulih', undefined, true, '2027-03-05', '08.30', 'perbaikan', 3, 3),
  p(20, 'Pak Arif', 'Kecamatan 3', 'merah', 'Salsa', 'aktif', undefined, false, '2027-03-06', '08.00', 'selesai', 4, 4),
  p(21, 'Bu Kartini', 'Kecamatan 1', 'merah', 'Dita', 'nonaktif', '2026-09-10', false, '2027-03-04', '07.45', 'kelurahan', 1, 0),
  p(23, 'Bu Ningsih', 'Kecamatan 3', 'merah', 'Salsa', 'aktif', undefined, false, '2027-03-06', '08.30', 'selesai', 4, 4),
  p(24, 'Pak Eko', 'Kecamatan 1', 'merah', 'Dita', 'nonaktif', '2026-12-28', false, '2027-03-06', '09.00', 'keputusan', 2, 2),

  // 6 Kuning (kontrol berkala, bulanan)
  p(3, 'Bu Sari', 'Kecamatan 2', 'kuning', 'Dita', 'pulih', undefined, true, '2027-03-14', '10.00', 'perbaikan', 3, 2),
  p(5, 'Bu Wati', 'Kecamatan 3', 'kuning', 'Salsa', 'nonaktif', '2027-01-12', true, '2027-03-12', '09.30', 'jaminan', 1, 1),
  p(8, 'Pak Joko', 'Kecamatan 3', 'kuning', 'Salsa', 'belum_cek', undefined, false, '2027-03-09', '10.30', 'faskes', 1, 0),
  p(12, 'Pak Wahyu', 'Kecamatan 1', 'kuning', 'Dita', 'nonaktif', '2027-01-05', false, '2027-03-15', '10.00', 'kelurahan', 1, 1),
  p(15, 'Bu Ratna', 'Kecamatan 1', 'kuning', 'Dita', 'belum_cek', undefined, false, '2027-03-18', '09.30', 'faskes', 2, 1),
  p(18, 'Pak Tono', 'Kecamatan 1', 'kuning', 'Dita', 'nonaktif', '2026-12-10', false, '2027-03-13', '10.00', 'kelurahan', 1, 1),

  // 4 Hijau (tanpa terapi rutin, jadwal sesuai kebutuhan — semua Aktif dengan data 4/4)
  p(6, 'Pak Bambang', 'Kecamatan 1', 'hijau', 'Dita', 'aktif', undefined, false, '2027-04-22', '08.00', 'selesai', 4, 4),
  p(16, 'Pak Dedi', 'Kecamatan 2', 'hijau', 'Raka', 'aktif', undefined, false, '2027-05-02', '08.00', 'selesai', 4, 4),
  p(19, 'Bu Maya', 'Kecamatan 2', 'hijau', 'Raka', 'aktif', undefined, false, '2027-04-20', '09.00', 'selesai', 4, 4),
  p(22, 'Pak Fajar', 'Kecamatan 2', 'hijau', 'Raka', 'aktif', undefined, false, '2027-05-17', '10.15', 'selesai', 4, 4),
];

export const INITIAL_TICKETS: TicketRecord[] = [
  {
    id: 'J-014',
    patientId: 'p-01',
    caseCode: 'K-001',
    patientNickname: 'Bu Rini',
    district: 'Kecamatan 1',
    group: 'merah',
    companion: 'Dita',
    createdAt: '2027-03-01',
    deadline: '2027-03-10',
    status: 'diproses',
    currentStage: 'Usulkan',
    bottleneckStage: 'kelurahan',
    activeRoutes: ['A', 'B', 'D'],
    routeARejected: false,
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: true },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: true },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: false },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: false },
    ],
    activities: [
      {
        id: 'act-1',
        date: '2027-03-01',
        actor: 'Bu Rini (Pasien)',
        actorRole: 'pasien',
        description: 'Melaporkan status jaminan Nonaktif sejak 1 Maret 2027 (belum pernah reaktivasi).',
        status: 'warning',
      },
      {
        id: 'act-2',
        date: '2027-03-01',
        actor: 'Dita (Pendamping)',
        actorRole: 'pendamping',
        description: 'Tiket J-014 dibuka dengan batas waktu 10 Maret 2027. Jalur A, B, dan D (terapi 4 Maret) aktif.',
        status: 'done',
      },
      {
        id: 'act-3',
        date: '2027-03-02',
        actor: 'Dita (Pendamping)',
        actorRole: 'pendamping',
        description: '3 dari 5 dokumen telah dicek di rumah pasien. Menunggu 2 dokumen tersisa sebelum persetujuan Koordinator.',
        status: 'pending',
      },
    ],
    notes: ['Terapi rutin berikutnya 4 Maret 2027. Pastikan pasien tetap berangkat.'],
    escalated: true,
    coordinatorRequested: false,
    callRequested: false,
  },
  {
    id: 'J-015',
    patientId: 'p-02',
    caseCode: 'K-002',
    patientNickname: 'Pak Hendra',
    district: 'Kecamatan 1',
    group: 'merah',
    companion: 'Dita',
    createdAt: '2027-02-24',
    deadline: '2027-03-06',
    status: 'diproses',
    currentStage: 'Rapikan berkas',
    bottleneckStage: 'faskes',
    activeRoutes: ['A', 'B'],
    routeARejected: false,
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: false },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: true },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: false },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: false },
    ],
    activities: [
      {
        id: 'act-h1',
        date: '2027-02-24',
        actor: 'Dita (Pendamping)',
        actorRole: 'pendamping',
        description: 'Tiket J-015 dibuka setelah laporan status nonaktif.',
        status: 'done',
      },
    ],
    notes: [],
    escalated: false,
    coordinatorRequested: false,
    callRequested: false,
  },
  {
    id: 'J-016',
    patientId: 'p-04',
    caseCode: 'K-004',
    patientNickname: 'Pak Agus',
    district: 'Kecamatan 2',
    group: 'merah',
    companion: 'Raka',
    createdAt: '2027-02-20',
    deadline: '2027-03-08',
    status: 'diproses',
    currentStage: 'Uji kelayakan',
    bottleneckStage: 'jaminan',
    activeRoutes: ['C', 'B'],
    routeARejected: false,
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: true },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: false },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: false },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: false },
    ],
    activities: [
      {
        id: 'act-a1',
        date: '2027-02-20',
        actor: 'Raka (Pendamping)',
        actorRole: 'pendamping',
        description: 'Jalur A tidak tersedia karena nonaktif lebih dari 6 bulan. Jalur C (Jaminan lain) dibuka.',
        status: 'warning',
      },
    ],
    notes: ['Perlu pendampingan skema jaminan daerah.'],
    escalated: false,
    coordinatorRequested: true,
    callRequested: false,
  },
  {
    id: 'J-017',
    patientId: 'p-07',
    caseCode: 'K-007',
    patientNickname: 'Bu Lestari',
    district: 'Kecamatan 2',
    group: 'merah',
    companion: 'Raka',
    createdAt: '2027-02-25',
    deadline: '2027-03-04',
    status: 'diproses',
    currentStage: 'Usulkan',
    bottleneckStage: 'keputusan',
    activeRoutes: ['A', 'B', 'D'],
    routeARejected: false,
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: true },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: true },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: true },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: true },
    ],
    activities: [
      {
        id: 'act-l1',
        date: '2027-02-25',
        actor: 'Raka (Pendamping)',
        actorRole: 'pendamping',
        description: 'Seluruh 5 dokumen lengkap dan sudah masuk tahap Usulkan. Menunggu Simulasi keputusan Koordinator.',
        status: 'warning',
      },
    ],
    notes: [],
    escalated: true,
    coordinatorRequested: true,
    callRequested: true,
  },
  {
    id: 'J-019',
    patientId: 'p-10',
    caseCode: 'K-010',
    patientNickname: 'Pak Rudi',
    district: 'Kecamatan 2',
    group: 'merah',
    companion: 'Raka',
    createdAt: '2027-02-26',
    deadline: '2027-03-09',
    status: 'terbuka',
    currentStage: 'Rapikan berkas',
    bottleneckStage: 'kelurahan',
    activeRoutes: ['A', 'B'],
    routeARejected: false,
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: true },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: false },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: false },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: false },
    ],
    activities: [
      {
        id: 'act-r1',
        date: '2027-02-26',
        actor: 'Raka (Pendamping)',
        actorRole: 'pendamping',
        description: 'Tiket J-019 dibuka. Berkas sedang dirapikan bersama keluarga.',
        status: 'pending',
      },
    ],
    notes: [],
    escalated: false,
    coordinatorRequested: false,
    callRequested: false,
  },
  {
    id: 'J-020',
    patientId: 'p-14',
    caseCode: 'K-014',
    patientNickname: 'Pak Slamet',
    district: 'Kecamatan 3',
    group: 'merah',
    companion: 'Salsa',
    createdAt: '2027-02-22',
    deadline: '2027-03-05',
    status: 'diproses',
    currentStage: 'Usulkan',
    bottleneckStage: 'keputusan',
    activeRoutes: ['A', 'B'],
    routeARejected: false,
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: true },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: true },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: false },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: true },
    ],
    activities: [
      {
        id: 'act-sl1',
        date: '2027-02-22',
        actor: 'Salsa (Pendamping)',
        actorRole: 'pendamping',
        description: 'Berkas pengajuan sudah masuk tahap menunggu keputusan.',
        status: 'pending',
      },
    ],
    notes: [],
    escalated: false,
    coordinatorRequested: false,
    callRequested: false,
  },
  {
    id: 'J-021',
    patientId: 'p-21',
    caseCode: 'K-021',
    patientNickname: 'Bu Kartini',
    district: 'Kecamatan 1',
    group: 'merah',
    companion: 'Dita',
    createdAt: '2027-02-27',
    deadline: '2027-03-06',
    status: 'terbuka',
    currentStage: 'Uji kelayakan',
    bottleneckStage: 'kelurahan',
    activeRoutes: ['A', 'B', 'D'],
    routeARejected: false,
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: false },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: false },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: false },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: false },
    ],
    activities: [
      {
        id: 'act-k1',
        date: '2027-02-27',
        actor: 'Bu Kartini (Pasien)',
        actorRole: 'pasien',
        description: 'Melaporkan status Nonaktif. Terapi rutin dekat (4 Maret 2027).',
        status: 'warning',
      },
    ],
    notes: [],
    escalated: true,
    coordinatorRequested: false,
    callRequested: false,
  },
  {
    id: 'J-022',
    patientId: 'p-24',
    caseCode: 'K-024',
    patientNickname: 'Pak Eko',
    district: 'Kecamatan 1',
    group: 'merah',
    companion: 'Dita',
    createdAt: '2027-02-23',
    deadline: '2027-03-11',
    status: 'diproses',
    currentStage: 'Usulkan',
    bottleneckStage: 'keputusan',
    activeRoutes: ['A', 'B'],
    routeARejected: false,
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: true },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: true },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: true },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: true },
    ],
    activities: [
      {
        id: 'act-e1',
        date: '2027-02-23',
        actor: 'Dita (Pendamping)',
        actorRole: 'pendamping',
        description: 'Semua berkas lengkap. Menunggu keputusan Koordinator.',
        status: 'pending',
      },
    ],
    notes: [],
    escalated: false,
    coordinatorRequested: true,
    callRequested: false,
  },
  {
    id: 'J-023',
    patientId: 'p-05',
    caseCode: 'K-005',
    patientNickname: 'Bu Wati',
    district: 'Kecamatan 3',
    group: 'kuning',
    companion: 'Salsa',
    createdAt: '2027-02-26',
    deadline: '2027-03-12',
    status: 'diproses',
    currentStage: 'Uji kelayakan',
    bottleneckStage: 'jaminan',
    activeRoutes: ['C', 'B'],
    routeARejected: false,
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: false },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: false },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: false },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: false },
    ],
    activities: [
      {
        id: 'act-w1',
        date: '2027-02-26',
        actor: 'Salsa (Pendamping)',
        actorRole: 'pendamping',
        description: 'Pasien pernah reaktivasi sebelumnya. Jalur C (Jaminan lain) dibuka otomatis.',
        status: 'warning',
      },
    ],
    notes: [],
    escalated: false,
    coordinatorRequested: true,
    callRequested: false,
  },
  {
    id: 'J-024',
    patientId: 'p-12',
    caseCode: 'K-012',
    patientNickname: 'Pak Wahyu',
    district: 'Kecamatan 1',
    group: 'kuning',
    companion: 'Dita',
    createdAt: '2027-02-28',
    deadline: '2027-03-15',
    status: 'terbuka',
    currentStage: 'Rapikan berkas',
    bottleneckStage: 'kelurahan',
    activeRoutes: ['A', 'B'],
    routeARejected: false,
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: false },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: false },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: false },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: false },
    ],
    activities: [
      {
        id: 'act-wa1',
        date: '2027-02-28',
        actor: 'Dita (Pendamping)',
        actorRole: 'pendamping',
        description: 'Tiket J-024 dibuka untuk persiapan kontrol berkala 15 Maret 2027.',
        status: 'pending',
      },
    ],
    notes: [],
    escalated: false,
    coordinatorRequested: false,
    callRequested: false,
  },
  {
    id: 'J-025',
    patientId: 'p-18',
    caseCode: 'K-018',
    patientNickname: 'Pak Tono',
    district: 'Kecamatan 1',
    group: 'kuning',
    companion: 'Dita',
    createdAt: '2027-02-27',
    deadline: '2027-03-13',
    status: 'diproses',
    currentStage: 'Rapikan berkas',
    bottleneckStage: 'kelurahan',
    activeRoutes: ['A', 'B'],
    routeARejected: false,
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: true },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: false },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: false },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: false },
    ],
    activities: [
      {
        id: 'act-t1',
        date: '2027-02-27',
        actor: 'Dita (Pendamping)',
        actorRole: 'pendamping',
        description: 'Menunggu surat keterangan kelurahan untuk melengkapi berkas.',
        status: 'pending',
      },
    ],
    notes: [],
    escalated: false,
    coordinatorRequested: false,
    callRequested: false,
  },
  // Closed approved ticket (always sorted LAST in lists)
  {
    id: 'J-018',
    patientId: 'p-03',
    caseCode: 'K-003',
    patientNickname: 'Bu Sari',
    district: 'Kecamatan 2',
    group: 'kuning',
    companion: 'Dita',
    createdAt: '2027-02-05',
    deadline: '2027-02-20',
    status: 'ditutup_disetujui',
    currentStage: 'Selesaikan',
    bottleneckStage: 'perbaikan',
    activeRoutes: ['B'],
    routeARejected: false,
    decision: {
      outcome: 'disetujui',
      decidedAt: '2027-02-18',
      decidedBy: 'Koordinator',
      note: 'Pengajuan disetujui pada simulasi keputusan. Dilanjutkan di JAMIN JAGA hingga 4 tugas perbaikan data terkonfirmasi.',
    },
    checklist: [
      { id: 'ktp-kk', label: 'KTP dan KK', checked: true },
      { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: true },
      { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: true },
      { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: true },
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: true },
    ],
    activities: [
      {
        id: 'act-s1',
        date: '2027-02-18',
        actor: 'Koordinator',
        actorRole: 'koordinator',
        description: 'Simulasi keputusan: Disetujui. Jalur A selesai, Jalur B dilanjutkan di JAMIN JAGA.',
        status: 'done',
      },
    ],
    notes: [],
    escalated: false,
    coordinatorRequested: false,
    callRequested: false,
  },
];

export const INITIAL_ALARMS: AlarmSchedule[] = [
  {
    id: 'alm-1',
    patientId: 'p-01',
    title: 'Terapi rutin (2 kali seminggu)',
    visitDate: '2027-03-04',
    visitTime: '08.00',
    enabled: true,
    reminderDaysBefore: 3,
    recurrence: 'dua_kali_seminggu',
  },
  {
    id: 'alm-2',
    patientId: 'p-01',
    title: 'Cek ulang status awal bulan',
    visitDate: '2027-04-01',
    visitTime: '09.00',
    enabled: true,
    reminderDaysBefore: 3,
    recurrence: 'bulanan',
  },
  {
    id: 'alm-3',
    patientId: 'p-02',
    title: 'Jadwal terapi rutin',
    visitDate: '2027-03-06',
    visitTime: '09.00',
    enabled: true,
    reminderDaysBefore: 3,
    recurrence: 'dua_kali_seminggu',
  },
];

export const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    patientId: 'p-01',
    ticketId: 'J-014',
    senderRole: 'pendamping',
    senderName: 'Dita',
    text: 'Halo Bu Rini, tetap berangkat terapi tanggal 4 Maret 2027 ya. Kami mengawal tiket J-014 yang jatuh tempo 10 Maret 2027.',
    date: '2027-03-01',
    time: '09.15',
  },
  {
    id: 'msg-2',
    patientId: 'p-01',
    ticketId: 'J-014',
    senderRole: 'pasien',
    senderName: 'Bu Rini',
    text: 'Terima kasih Nak Dita. Status nonaktif sejak 1 Maret 2027, belum pernah reaktivasi, dan berkas KTP serta KK sudah saya pegang di rumah.',
    date: '2027-03-02',
    time: '08.20',
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'Terapi Bu Rini tinggal 2 hari (4 Maret 2027)',
    message: 'Status Jaminan Nonaktif sejak 1 Maret 2027. Jalur D (Darurat) aktif mendampingi Jalur A dan B pada Tiket J-014.',
    date: '2027-03-02',
    severity: 'danger',
    read: false,
    targetRoute: 'jamin-urus',
    patientId: 'p-01',
    ticketId: 'J-014',
  },
  {
    id: 'notif-2',
    title: 'Pak Agus melewati batas 6 bulan nonaktif',
    message: 'Jalur A tidak tersedia. Jalur C (Jaminan lain) aktif pada Tiket J-016.',
    date: '2027-03-02',
    severity: 'warning',
    read: false,
    targetRoute: 'ruang-pendamping',
    patientId: 'p-04',
    ticketId: 'J-016',
  },
  {
    id: 'notif-3',
    title: 'Pengingat perbaikan data Bu Sari',
    message: 'Status Jaminan Pulih. Masih ada 2 tugas data yang menunggu konfirmasi pendamping di JAMIN JAGA.',
    date: '2027-03-02',
    severity: 'info',
    read: true,
    targetRoute: 'jamin-jaga',
    patientId: 'p-03',
  },
];

export const BERANDA_FAQS = [
  {
    question: 'Apakah JAMIN meminta NIK, diagnosis, PIN, atau uang?',
    answer:
      'Tidak. JAMIN tidak pernah meminta NIK, riwayat diagnosis, PIN, OTP, kata sandi, atau uang dalam bentuk apa pun.',
  },
  {
    question: 'Siapa saja yang dapat menggunakan JAMIN?',
    answer:
      'Pasien kronis, anggota keluarga yang membantu orang tua berobat, serta Pendamping Muda dan koordinator di Palembang.',
  },
  {
    question: 'Bagaimana jika status nonaktif saat jadwal kontrol sudah dekat?',
    answer:
      'Tetap berangkat berobat sesuai jadwal. Gunakan JAMIN URUS agar pendamping membantu menghubungi petugas terkait.',
  },
  {
    question: 'Siapa yang mengawal perbaikan data keluarga saya?',
    answer:
      'Pendamping Muda terlatih memantau tiket Anda melalui JAMIN JAGA hingga seluruh data keluarga selesai diperbaiki.',
  },
];

export const BANTUAN_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'Apakah JAMIN membaca data langsung dari BPJS Kesehatan?',
    answer:
      'Tidak. Pasien atau keluarga mengecek status secara mandiri lewat kanal resmi (Mobile JKN, PANDAWA, atau telepon 165), lalu melaporkan hasilnya di JAMIN CEK.',
    keywords: 'apakah jamin membaca data langsung bpjs cek status mandiri',
  },
  {
    id: 'faq-2',
    question: 'Apakah pendampingan JAMIN berbayar?',
    answer:
      'Tidak. Seluruh pendampingan JAMIN gratis. Kader JAMIN tidak pernah meminta uang, imbalan, PIN, atau OTP dalam bentuk apa pun.',
    keywords: 'berbayar gratis biaya uang',
  },
  {
    id: 'faq-3',
    question: 'Jika status nonaktif, apakah saya harus menunda jadwal berobat?',
    answer:
      'Jangan menunda terapi. Tetap berangkat berobat sesuai jadwal, dan hubungi pendamping agar kami bisa membantu proses di jalur JAMIN URUS.',
    keywords: 'nonaktif menunda jadwal berobat terapi',
  },
  {
    id: 'faq-4',
    question: 'Mengapa JAMIN tidak meminta NIK, diagnosis, atau foto berkas?',
    answer:
      'Untuk melindungi privasi pasien dan keluarga. Berkas fisik tetap dipegang pasien, dan pendamping hanya mencatat progres tahapan tiket.',
    keywords: 'nik diagnosis foto berkas privasi',
  },
  {
    id: 'faq-5',
    question: 'Bagaimana jika pasien lansia tidak punya ponsel pintar?',
    answer:
      'Pendamping muda dapat menghubungi lewat telepon biasa atau melalui anggota keluarga yang mendampingi.',
    keywords: 'lansia ponsel pintar telepon',
  },
  {
    id: 'faq-6',
    question: 'Apa fungsi JAMIN JAGA setelah kartu kembali aktif?',
    answer:
      'JAMIN JAGA mendampingi keluarga menyelesaikan perbaikan data di kelurahan atau Dinsos agar status kepesertaan tidak terputus lagi di bulan berikutnya.',
    keywords: 'jamin jaga aktif perbaikan data',
  },
];

export const BELAJAR_MANDIRI_ITEMS = [
  {
    step: 1,
    title: 'Mengapa data keluarga harus sesuai',
    description:
      'Data kependudukan yang cocok mencegah status kepesertaan tiba-tiba nonaktif di bulan berikutnya.',
  },
  {
    step: 2,
    title: 'Kapan harus cek ulang sebelum berobat',
    description:
      'Biasakan memeriksa status tiga hari sebelum tanggal kontrol melalui kanal resmi atau JAMIN CEK.',
  },
  {
    step: 3,
    title: 'Siapa yang dihubungi bila ada kendala',
    description:
      'Segera kabari Pendamping Muda Anda jika ada perubahan anggota keluarga atau surat baru dari kelurahan.',
  },
];

export interface PresentationStep {
  id: number;
  key:
    | 'alarm'
    | 'lapor-nonaktif'
    | 'perisai-retak'
    | 'tiket-terbuka'
    | 'berkas-lengkap'
    | 'koordinator-setuju'
    | 'data-konfirmasi'
    | 'perisai-pulih'
    | 'dasbor-berubah'
    | 'ringkasan';
  title: string;
  description: string;
  route: 'beranda' | 'jamin-cek' | 'jamin-urus' | 'ruang-pendamping' | 'jamin-jaga' | 'peta-hambatan';
  role: 'pasien' | 'pendamping' | 'koordinator';
  targetSelector?: string;
  durationSec: number;
}

export const PRESENTATION_STEPS: PresentationStep[] = [
  {
    id: 1,
    key: 'alarm',
    title: '1. Alarm Terapi Rutin',
    description: 'Salinan demo aktif. Alarm Bu Rini mengingatkan terapi 4 Maret 2027 (2 kali seminggu).',
    route: 'jamin-cek',
    role: 'pasien',
    targetSelector: '[data-demo-id="alarm-section"]',
    durationSec: 8,
  },
  {
    id: 2,
    key: 'lapor-nonaktif',
    title: '2. Lapor Status Nonaktif',
    description: 'Pasien melaporkan Nonaktif sejak 1 Maret 2027 dan belum pernah reaktivasi.',
    route: 'jamin-cek',
    role: 'pasien',
    targetSelector: '[data-demo-id="cek-report-section"]',
    durationSec: 9,
  },
  {
    id: 3,
    key: 'perisai-retak',
    title: '3. Perisai Retak',
    description: 'Inti Jaminan langsung berubah menampilkan retakan emas karena Status Jaminan Nonaktif.',
    route: 'beranda',
    role: 'pasien',
    targetSelector: '[data-demo-id="inti-jaminan-shield"]',
    durationSec: 9,
  },
  {
    id: 4,
    key: 'tiket-terbuka',
    title: '4. Tiket J-014 Masuk',
    description: 'Tiket J-014 terbuka untuk Dita dengan Jalur A, B, dan D (Darurat) aktif bersama.',
    route: 'jamin-urus',
    role: 'pendamping',
    targetSelector: '[data-demo-id="route-map-section"]',
    durationSec: 9,
  },
  {
    id: 5,
    key: 'berkas-lengkap',
    title: '5. Dokumen Lengkap',
    description: 'Pendamping mencentang seluruh 5 berkas di rumah dan menandai tahap 3 "Usulkan" selesai.',
    route: 'jamin-urus',
    role: 'pendamping',
    targetSelector: '[data-demo-id="ticket-checklist-section"]',
    durationSec: 9,
  },
  {
    id: 6,
    key: 'koordinator-setuju',
    title: '6. Koordinator Menyetujui',
    description: 'Hanya Koordinator yang mencatat Simulasi keputusan: Disetujui. Jalur A Selesai, B ke JAGA, C Tidak diperlukan.',
    route: 'ruang-pendamping',
    role: 'koordinator',
    targetSelector: '[data-demo-id="decision-section"]',
    durationSec: 10,
  },
  {
    id: 7,
    key: 'data-konfirmasi',
    title: '7. Data Dikonfirmasi',
    description: 'Keempat tugas perbaikan data dikonfirmasi pendamping hingga seluruh segmen perisai menyala biru.',
    route: 'jamin-jaga',
    role: 'pendamping',
    targetSelector: '[data-demo-id="jaga-shield-section"]',
    durationSec: 9,
  },
  {
    id: 8,
    key: 'perisai-pulih',
    title: '8. Perisai Pulih & Aktif',
    description: 'Status jaminan kembali Aktif dan Inti Jaminan kembali utuh bercahaya biru tenang.',
    route: 'beranda',
    role: 'pasien',
    targetSelector: '[data-demo-id="inti-jaminan-shield"]',
    durationSec: 9,
  },
  {
    id: 9,
    key: 'dasbor-berubah',
    title: '9. Dampak di Peta Hambatan',
    description: 'Data anonim (K-001–K-024) otomatis berubah. Pasien aktif & data 4/4 dikecualikan dari hambatan.',
    route: 'peta-hambatan',
    role: 'koordinator',
    targetSelector: '[data-demo-id="peta-kpi-section"]',
    durationSec: 9,
  },
  {
    id: 10,
    key: 'ringkasan',
    title: '10. Ringkasan Akhir Demo',
    description: 'Alur lengkap selesai pada salinan sementara. Menutup presentasi akan mengembalikan data Anda sebelumnya.',
    route: 'beranda',
    role: 'koordinator',
    durationSec: 9,
  },
];

export const COMPANION_OPTIONS = ['Dita', 'Raka', 'Salsa'] as const;
