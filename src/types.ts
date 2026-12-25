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

/** Canonical insurance status (Status Jaminan) — kept separate from Ticket Status */
export type InsuranceStatus = 'aktif' | 'nonaktif' | 'pulih' | 'belum_cek';

/** Visual shield state derived consistently across app */
export type ShieldVisualState = 'aktif' | 'nonaktif' | 'diproses' | 'pulih';

/** Essay-aligned risk groups */
export type RiskGroup = 'merah' | 'kuning' | 'hijau';

export type RouteId = 'A' | 'B' | 'C' | 'D';

export type DistrictKey = 'Kecamatan 1' | 'Kecamatan 2' | 'Kecamatan 3';

export type BottleneckStageKey =
  | 'faskes'
  | 'kelurahan'
  | 'keputusan'
  | 'perbaikan'
  | 'jaminan'
  | 'selesai';

export type ActiveBottleneckStageKey = Exclude<BottleneckStageKey, 'selesai'>;

export type ReactivationHistory = 'belum' | 'pernah' | 'tidak_tahu';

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
  actorRole?: UserRole | 'sistem';
  description: string;
  status: 'done' | 'pending' | 'upcoming' | 'warning';
}

export interface VisitHistoryEntry {
  id: string;
  date: string;
  time: string;
  note: string;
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
  recurrence?: 'dua_kali_seminggu' | 'bulanan' | 'sekali';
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
  caseCode: string; // Anonymous code e.g. K-001
  nickname: string;
  district: DistrictKey;
  group: RiskGroup;
  companion: string;
  /** Canonical insurance status (Status Jaminan) */
  status: InsuranceStatus;
  /** Date when status became inactive (YYYY-MM-DD), if known */
  inactiveSince?: string;
  /** True when patient explicitly answered "Tidak tahu" for inactive date */
  inactiveUnknown?: boolean;
  /** Whether patient ever reactivated before */
  everReactivated: boolean;
  /** Explicit 3-state reactivation history when reported */
  reactivationHistory?: ReactivationHistory;
  nextVisitDate: string; // YYYY-MM-DD
  nextVisitTime: string; // HH:mm
  visitStepToggle?: boolean; // alternates +3 / +4 days for twice-weekly Merah
  visitHistory: VisitHistoryEntry[];
  bottleneckStage: BottleneckStageKey;
  lastCheckedDate: string; // YYYY-MM-DD
  dataTasks: DataCorrectionTask[];
}

export type TicketStatus =
  | 'terbuka'
  | 'diproses'
  | 'ditutup_disetujui'
  | 'ditutup_ditolak';

export interface TicketRecord {
  id: string;
  patientId: string;
  caseCode: string;
  patientNickname: string;
  district: DistrictKey;
  group: RiskGroup;
  companion: string;
  createdAt: string; // YYYY-MM-DD
  deadline: string; // YYYY-MM-DD
  status: TicketStatus;
  currentStage:
    | 'Uji kelayakan'
    | 'Rapikan berkas'
    | 'Usulkan'
    | 'Selesaikan';
  bottleneckStage: ActiveBottleneckStageKey;
  activeRoutes: RouteId[];
  routeARejected: boolean;
  needsCompanionCheck?: boolean;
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
  createdByTimeMachine?: boolean;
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

export interface NonaktifReportDetails {
  inactiveSince?: string;
  inactiveUnknown: boolean;
  reactivationHistory: ReactivationHistory;
}
