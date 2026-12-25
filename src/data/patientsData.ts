import {
  AlarmSchedule,
  AppNotification,
  BottleneckStageKey,
  ChatMessage,
  DataCorrectionTask,
  DistrictKey,
  FaqItem,
  PatientCoreStatus,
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
      responsible: 'Keluarga & ' + companion,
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
  id: string,
  nickname: string,
  district: DistrictKey,
  group: RiskGroup,
  companion: string,
  status: PatientCoreStatus,
  inactiveSince: string | undefined,
  everReactivated: boolean,
  nextVisitDate: string,
  nextVisitTime: string,
  bottleneckStage: BottleneckStageKey,
  doneTasks: number,
  confirmedTasks: number
): PatientRecord {
  return {
    id,
    nickname,
    district,
    group,
    companion,
    status,
    inactiveSince,
    everReactivated,
    nextVisitDate,
    nextVisitTime,
    bottleneckStage,
    lastCheckedDate: '2027-02-26',
    dataTasks: makeDataTasks(doneTasks, confirmedTasks, '2027-02-26', companion),
  };
}

/**
 * 24 fictional patients across 3 districts and 3 risk groups.
 * Strictly nicknames only — NO NIK, NO diagnosis, NO address, NO PIN/OTP.
 */
export const INITIAL_PATIENTS: PatientRecord[] = [
  // Featured test profiles at top
  p('p-01', 'Bu Rini', 'Kecamatan 1', 'merah', 'Dita', 'nonaktif', '2026-12-20', false, '2027-03-03', '08.00', 'kelurahan', 2, 2),
  p('p-02', 'Pak Hendra', 'Kecamatan 1', 'merah', 'Dita', 'diproses', '2026-11-10', false, '2027-03-06', '09.00', 'faskes', 2, 1),
  p('p-03', 'Bu Sari', 'Kecamatan 2', 'kuning', 'Dita', 'pulih', undefined, true, '2027-03-14', '10.00', 'perbaikan', 3, 2),
  p('p-04', 'Pak Agus', 'Kecamatan 2', 'merah', 'Raka', 'nonaktif', '2026-07-01', false, '2027-03-08', '08.30', 'jaminan', 1, 0), // > 6 months inactive!
  p('p-05', 'Bu Wati', 'Kecamatan 3', 'kuning', 'Salsa', 'nonaktif', '2027-01-12', true, '2027-03-12', '09.30', 'jaminan', 1, 1), // Already reactivated!
  p('p-06', 'Pak Bambang', 'Kecamatan 1', 'hijau', 'Dita', 'aktif', undefined, false, '2027-03-22', '08.00', 'perbaikan', 4, 4),
  p('p-07', 'Bu Lestari', 'Kecamatan 2', 'merah', 'Raka', 'diproses', '2026-12-01', false, '2027-03-02', '07.30', 'keputusan', 2, 1), // Emergency < 3 days
  p('p-08', 'Pak Joko', 'Kecamatan 3', 'kuning', 'Salsa', 'belum_cek', undefined, false, '2027-03-09', '10.30', 'faskes', 1, 0),
  p('p-09', 'Bu Nur', 'Kecamatan 1', 'hijau', 'Dita', 'aktif', undefined, false, '2027-03-27', '08.00', 'perbaikan', 4, 4),
  p('p-10', 'Pak Rudi', 'Kecamatan 2', 'merah', 'Raka', 'diproses', '2026-10-15', false, '2027-03-11', '08.30', 'kelurahan', 2, 1),
  p('p-11', 'Bu Dewi', 'Kecamatan 3', 'hijau', 'Salsa', 'aktif', undefined, false, '2027-03-29', '09.00', 'perbaikan', 4, 4),
  p('p-12', 'Pak Wahyu', 'Kecamatan 1', 'kuning', 'Dita', 'nonaktif', '2027-01-05', false, '2027-03-15', '10.00', 'kelurahan', 1, 1),
  p('p-13', 'Bu Yuni', 'Kecamatan 2', 'hijau', 'Raka', 'aktif', undefined, false, '2027-03-25', '08.00', 'perbaikan', 4, 4),
  p('p-14', 'Pak Slamet', 'Kecamatan 3', 'merah', 'Salsa', 'diproses', '2026-11-28', false, '2027-03-07', '08.00', 'keputusan', 3, 2),
  p('p-15', 'Bu Ratna', 'Kecamatan 1', 'kuning', 'Dita', 'belum_cek', undefined, false, '2027-03-18', '09.30', 'faskes', 2, 1),
  p('p-16', 'Pak Dedi', 'Kecamatan 2', 'hijau', 'Raka', 'aktif', undefined, false, '2027-04-02', '08.00', 'perbaikan', 4, 4),
  p('p-17', 'Bu Sri', 'Kecamatan 3', 'merah', 'Salsa', 'pulih', undefined, true, '2027-03-16', '08.30', 'perbaikan', 3, 3),
  p('p-18', 'Pak Tono', 'Kecamatan 1', 'kuning', 'Dita', 'diproses', '2026-12-10', false, '2027-03-13', '10.00', 'kelurahan', 2, 1),
  p('p-19', 'Bu Maya', 'Kecamatan 2', 'kuning', 'Raka', 'aktif', undefined, false, '2027-03-20', '09.00', 'keputusan', 4, 4),
  p('p-20', 'Pak Arif', 'Kecamatan 3', 'hijau', 'Salsa', 'aktif', undefined, false, '2027-03-26', '08.00', 'perbaikan', 4, 4),
  p('p-21', 'Bu Kartini', 'Kecamatan 1', 'merah', 'Dita', 'nonaktif', '2026-09-10', false, '2027-03-05', '07.45', 'kelurahan', 1, 0),
  p('p-22', 'Pak Fajar', 'Kecamatan 2', 'kuning', 'Raka', 'belum_cek', undefined, false, '2027-03-17', '10.15', 'faskes', 2, 0),
  p('p-23', 'Bu Ningsih', 'Kecamatan 3', 'hijau', 'Salsa', 'aktif', undefined, false, '2027-04-05', '08.30', 'perbaikan', 4, 4),
  p('p-24', 'Pak Eko', 'Kecamatan 1', 'kuning', 'Dita', 'diproses', '2026-12-28', false, '2027-03-10', '09.00', 'keputusan', 2, 1),
];

export const INITIAL_TICKETS: TicketRecord[] = [
  {
    id: 'J-014',
    patientId: 'p-01',
    patientNickname: 'Bu Rini',
    district: 'Kecamatan 1',
    group: 'merah',
    companion: 'Dita',
    createdAt: '2027-02-24',
    deadline: '2027-03-08',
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
        date: '2027-02-24',
        actor: 'Dita',
        description: 'Tiket J-014 dibuka. Dita menghubungi Bu Rini dan memeriksa kelayakan awal.',
        status: 'done',
      },
      {
        id: 'act-2',
        date: '2027-02-27',
        actor: 'Raka',
        description: 'Bu Rini tetap berangkat terapi sesuai jadwal. Raka mendampingi merapikan berkas.',
        status: 'done',
      },
      {
        id: 'act-3',
        date: '2027-03-01',
        actor: 'Dita',
        description: 'Jalur A (Reaktivasi), Jalur B (Perbaikan data), dan Jalur D (Darurat) aktif bersama.',
        status: 'pending',
      },
    ],
    notes: [],
    escalated: false,
    coordinatorRequested: false,
    callRequested: false,
  },
  {
    id: 'J-015',
    patientId: 'p-02',
    patientNickname: 'Pak Hendra',
    district: 'Kecamatan 1',
    group: 'merah',
    companion: 'Dita',
    createdAt: '2027-02-21',
    deadline: '2027-03-05',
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
        date: '2027-02-21',
        actor: 'Dita',
        description: 'Tiket J-015 dibuka setelah laporan status nonaktif.',
        status: 'done',
      },
      {
        id: 'act-h2',
        date: '2027-02-25',
        actor: 'Dita',
        description: 'Menunggu konfirmasi surat keterangan dari fasilitas kesehatan.',
        status: 'pending',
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
    patientNickname: 'Pak Agus',
    district: 'Kecamatan 2',
    group: 'merah',
    companion: 'Raka',
    createdAt: '2027-02-20',
    deadline: '2027-03-07',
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
        actor: 'Raka',
        description: 'Jalur A tidak tersedia karena nonaktif lebih dari 6 bulan. Jalur C (Jaminan lain) diaktifkan.',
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
    patientNickname: 'Bu Lestari',
    district: 'Kecamatan 2',
    group: 'merah',
    companion: 'Raka',
    createdAt: '2027-02-22',
    deadline: '2027-03-03',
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
      { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: false },
    ],
    activities: [
      {
        id: 'act-l1',
        date: '2027-02-22',
        actor: 'Raka',
        description: 'Jadwal kontrol tinggal 1 hari lagi. Jalur D (Darurat) aktif mendampingi.',
        status: 'warning',
      },
    ],
    notes: [],
    escalated: true,
    coordinatorRequested: true,
    callRequested: true,
  },
  {
    id: 'J-018',
    patientId: 'p-03',
    patientNickname: 'Bu Sari',
    district: 'Kecamatan 2',
    group: 'kuning',
    companion: 'Dita',
    createdAt: '2027-02-05',
    deadline: '2027-02-20',
    status: 'ditutup_disetujui',
    currentStage: 'Selesaikan',
    bottleneckStage: 'perbaikan',
    activeRoutes: ['A', 'B'],
    routeARejected: false,
    decision: {
      outcome: 'disetujui',
      decidedAt: '2027-02-18',
      decidedBy: 'Koordinator (Simulasi keputusan)',
      note: 'Status kembali aktif. Dilanjutkan ke JAMIN JAGA hingga 4 tugas perbaikan data terkonfirmasi.',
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
        description: 'Simulasi keputusan: Disetujui. Pemantauan berlanjut di JAMIN JAGA.',
        status: 'done',
      },
    ],
    notes: [],
    escalated: false,
    coordinatorRequested: false,
    callRequested: false,
  },
  {
    id: 'J-019',
    patientId: 'p-10',
    patientNickname: 'Pak Rudi',
    district: 'Kecamatan 2',
    group: 'merah',
    companion: 'Raka',
    createdAt: '2027-02-23',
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
        date: '2027-02-23',
        actor: 'Raka',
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
    patientNickname: 'Pak Slamet',
    district: 'Kecamatan 3',
    group: 'merah',
    companion: 'Salsa',
    createdAt: '2027-02-19',
    deadline: '2027-03-04',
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
        date: '2027-02-19',
        actor: 'Salsa',
        description: 'Berkas pengajuan sudah masuk tahap menunggu keputusan.',
        status: 'pending',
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
    title: 'Kontrol terapi rutin',
    visitDate: '2027-03-03',
    visitTime: '08.00',
    enabled: true,
    reminderDaysBefore: 3,
  },
  {
    id: 'alm-2',
    patientId: 'p-01',
    title: 'Cek ulang status awal bulan',
    visitDate: '2027-04-01',
    visitTime: '09.00',
    enabled: true,
    reminderDaysBefore: 3,
  },
  {
    id: 'alm-3',
    patientId: 'p-02',
    title: 'Jadwal kontrol berkala',
    visitDate: '2027-03-06',
    visitTime: '09.00',
    enabled: true,
    reminderDaysBefore: 3,
  },
];

export const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    patientId: 'p-01',
    ticketId: 'J-014',
    senderRole: 'pendamping',
    senderName: 'Dita',
    text: 'Halo Bu Rini, tetap berangkat terapi tanggal 3 Maret ya. Kami bantu mengawal tiket J-014.',
    date: '2027-02-28',
    time: '09.15',
  },
  {
    id: 'msg-2',
    patientId: 'p-01',
    ticketId: 'J-014',
    senderRole: 'pasien',
    senderName: 'Bu Rini',
    text: 'Terima kasih Nak Dita, berkas KTP dan KK sudah saya pegang di rumah.',
    date: '2027-02-28',
    time: '10.02',
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'Jadwal terapi Bu Rini kurang dari 3 hari',
    message: 'Jalur D (Darurat) aktif mendampingi Jalur A dan B pada Tiket J-014.',
    date: '2027-03-01',
    severity: 'danger',
    read: false,
    targetRoute: 'jamin-urus',
    patientId: 'p-01',
    ticketId: 'J-014',
  },
  {
    id: 'notif-2',
    title: 'Pak Agus melewati batas 6 bulan nonaktif',
    message: 'Jalur A tidak tersedia. Jalur C (Jaminan lain) direkomendasikan otomatis.',
    date: '2027-03-01',
    severity: 'warning',
    read: false,
    targetRoute: 'ruang-pendamping',
    patientId: 'p-04',
    ticketId: 'J-016',
  },
  {
    id: 'notif-3',
    title: 'Pengingat perbaikan data Bu Sari',
    message: 'Masih ada 2 tugas data yang menunggu konfirmasi pendamping di JAMIN JAGA.',
    date: '2027-03-01',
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
  title: string;
  description: string;
  route: 'beranda' | 'jamin-cek' | 'jamin-urus' | 'ruang-pendamping' | 'jamin-jaga' | 'peta-hambatan';
  role: 'pasien' | 'pendamping' | 'koordinator';
  durationSec: number;
}

export const PRESENTATION_STEPS: PresentationStep[] = [
  {
    id: 1,
    title: '1. Inti Jaminan & Alarm Berobat',
    description:
      'Di Beranda, perisai 3D "Inti Jaminan" langsung memperlihatkan status aktif pasien (Bu Rini) sebelum berangkat berobat.',
    route: 'beranda',
    role: 'pasien',
    durationSec: 15,
  },
  {
    id: 2,
    title: '2. Cek Status Mandiri (JAMIN CEK)',
    description:
      'Pasien memeriksa kanal resmi lalu melaporkan hasil. Radar memindai dan langsung membuka tiket bila status nonaktif.',
    route: 'jamin-cek',
    role: 'pasien',
    durationSec: 15,
  },
  {
    id: 3,
    title: '3. Peta Jalur A–D (JAMIN URUS)',
    description:
      'Sistem otomatis menilai aturan 6 bulan, riwayat reaktivasi, dan tenggat terapi <3 hari pada peta jalur bercahaya.',
    route: 'jamin-urus',
    role: 'pasien',
    durationSec: 18,
  },
  {
    id: 4,
    title: '4. Ruang Pendamping & Keputusan',
    description:
      'Pendamping mengelola tiket, mengirim pesan ke pasien, dan mencatat "Simulasi keputusan" untuk menutup tiket secara resmi.',
    route: 'ruang-pendamping',
    role: 'pendamping',
    durationSec: 16,
  },
  {
    id: 5,
    title: '5. Perisai 4 Segmen (JAMIN JAGA)',
    description:
      'Setelah disetujui, 4 tugas perbaikan data dikawal hingga seluruh segmen perisai menyala biru-emas.',
    route: 'jamin-jaga',
    role: 'pendamping',
    durationSec: 13,
  },
  {
    id: 6,
    title: '6. Peta Hambatan Langsung',
    description:
      'Koordinator memantau aliran kasus animasi dan indikator yang dihitung langsung dari 24 pasien ilustrasi.',
    route: 'peta-hambatan',
    role: 'koordinator',
    durationSec: 13,
  },
];
