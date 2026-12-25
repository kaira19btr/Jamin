export type PageRoute =
  | 'beranda'
  | 'jamin-cek'
  | 'jamin-urus'
  | 'jamin-jaga'
  | 'peta-hambatan'
  | 'ruang-pendamping'
  | 'bantuan';

export type UserRole = 'pasien' | 'pendamping' | 'koordinator';

export type ThemeMode = 'dark' | 'light';

export type CekResult = 'aktif' | 'nonaktif' | 'belum';

export type PatientCoreStatus = 'aktif' | 'nonaktif' | 'diproses' | 'pulih' | 'belum_cek';

export type RiskGroup = 'merah' | 'kuning' | 'hijau';

export type RouteId = 'A' | 'B' | 'C' | 'D';

export type DistrictKey = 'Kecamatan 1' | 'Kecamatan 2' | 'Kecamatan 3';

export type BottleneckStageKey =
  | 'faskes'
  | 'kelurahan'
  | 'keputusan'
  | 'perbaikan'
  | 'jaminan';

export interface RouteEvaluation {
  id: RouteId;
  title: string;
  description: string;
  eligible: boolean;
  active: boolean;
  statusLabel: string;
  reason: string;
}

export interface DocumentChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface ActivityEntry {
  id: string;
  date: string;
  actor: string;
  description: string;
  status: 'done' | 'pending' | 'upcoming' | 'warning';
}

export interface AlarmSchedule {
  id: string;
  patientId: string;
  title: string;
  visitDate: string; // YYYY-MM-DD
  visitTime: string; // HH:mm
  enabled: boolean;
  reminderDaysBefore: number;
  snoozedUntil?: string; // YYYY-MM-DD
}

export interface DataCorrectionTask {
  id: string;
  step: number;
  label: string;
  meaning: string;
  responsible: string;
  deadline: string; // YYYY-MM-DD
  patientReported: boolean;
  companionConfirmed: boolean;
  updatedAt: string;
}

export interface PatientRecord {
  id: string;
  nickname: string;
  district: DistrictKey;
  group: RiskGroup;
  companion: string;
  status: PatientCoreStatus;
  /** Date when status became inactive (YYYY-MM-DD), if applicable */
  inactiveSince?: string;
  everReactivated: boolean;
  nextVisitDate: string; // YYYY-MM-DD
  nextVisitTime: string; // HH:mm
  bottleneckStage: BottleneckStageKey;
  lastCheckedDate: string; // YYYY-MM-DD
  dataTasks: DataCorrectionTask[];
}

export interface TicketRecord {
  id: string;
  patientId: string;
  patientNickname: string;
  district: DistrictKey;
  group: RiskGroup;
  companion: string;
  createdAt: string; // YYYY-MM-DD
  deadline: string; // YYYY-MM-DD
  status: 'terbuka' | 'diproses' | 'ditutup_disetujui' | 'ditutup_ditolak';
  currentStage:
    | 'Uji kelayakan'
    | 'Rapikan berkas'
    | 'Usulkan'
    | 'Selesaikan';
  bottleneckStage: BottleneckStageKey;
  activeRoutes: RouteId[];
  routeARejected: boolean;
  decision?: {
    outcome: 'disetujui' | 'ditolak';
    decidedAt: string;
    decidedBy: string;
    note: string;
  };
  checklist: DocumentChecklistItem[];
  activities: ActivityEntry[];
  notes: string[];
  escalated: boolean;
  coordinatorRequested: boolean;
  callRequested: boolean;
}

export interface ChatMessage {
  id: string;
  patientId: string;
  ticketId?: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  date: string; // YYYY-MM-DD
  time: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  date: string; // YYYY-MM-DD
  severity: 'info' | 'warning' | 'danger' | 'success';
  read: boolean;
  targetRoute: PageRoute;
  patientId?: string;
  ticketId?: string;
}

export interface CardDetailPayload {
  title: string;
  subtitle?: string;
  meaning: string;
  status: string;
  statusTone?: 'success' | 'warning' | 'danger' | 'info' | 'gold';
  nextStep: string;
  responsible: string;
  deadline: string;
  history: { date: string; text: string }[];
  actionLabel?: string;
  onAction?: () => void;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  keywords: string;
}
