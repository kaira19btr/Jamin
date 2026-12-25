import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlarmSchedule,
  AppNotification,
  CardDetailPayload,
  CekResult,
  ChatMessage,
  NonaktifReportDetails,
  PageRoute,
  PatientRecord,
  RouteId,
  ThemeMode,
  TicketRecord,
  UserRole,
} from '../types';
import {
  INITIAL_ALARMS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PATIENTS,
  INITIAL_TICKETS,
} from '../data/patientsData';
import {
  TIME_END,
  TIME_START,
  addDaysIso,
  addMonthsIso,
  diffDays,
  formatDateId,
  formatDecimalId,
  inactiveMonthsOrNull,
} from '../utils/dateUtils';
import {
  evaluateRoutes,
  getActorLabel,
  getApprovalReadiness,
  isTicketClosed,
} from '../utils/caseRules';

const STORAGE_KEY = 'jamin_command_center_v4';

interface PersistedState {
  role: UserRole;
  assignedCompanion: string;
  theme: ThemeMode;
  easyMode: boolean;
  lite2DMode: boolean;
  currentDate: string; // YYYY-MM-DD (Mesin Waktu)
  activePatientId: string;
  activeTicketId: string;
  patients: PatientRecord[];
  tickets: TicketRecord[];
  alarms: AlarmSchedule[];
  messages: ChatMessage[];
  notifications: AppNotification[];
  triggeredDateKeys: string[];
}

interface TimeSnapshot {
  patients: PatientRecord[];
  tickets: TicketRecord[];
  alarms: AlarmSchedule[];
  notifications: AppNotification[];
  triggeredDateKeys: string[];
  currentDate: string;
}

const DEFAULT_STATE: PersistedState = {
  role: 'pasien',
  assignedCompanion: 'Dita',
  theme: 'dark',
  easyMode: false,
  lite2DMode: false,
  currentDate: TIME_START,
  activePatientId: 'p-01',
  activeTicketId: 'J-014',
  patients: INITIAL_PATIENTS,
  tickets: INITIAL_TICKETS,
  alarms: INITIAL_ALARMS,
  messages: INITIAL_MESSAGES,
  notifications: INITIAL_NOTIFICATIONS,
  triggeredDateKeys: ['2027-03-02-init'],
};

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      patients:
        Array.isArray(parsed.patients) && parsed.patients.length >= 24
          ? parsed.patients
          : DEFAULT_STATE.patients,
      tickets:
        Array.isArray(parsed.tickets) && parsed.tickets.length > 0
          ? parsed.tickets
          : DEFAULT_STATE.tickets,
      alarms: Array.isArray(parsed.alarms) ? parsed.alarms : DEFAULT_STATE.alarms,
      messages: Array.isArray(parsed.messages)
        ? parsed.messages
        : DEFAULT_STATE.messages,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : DEFAULT_STATE.notifications,
      triggeredDateKeys: Array.isArray(parsed.triggeredDateKeys)
        ? parsed.triggeredDateKeys
        : DEFAULT_STATE.triggeredDateKeys,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function advanceRecurringDate(
  visitDate: string,
  group: PatientRecord['group'],
  toggle: boolean
): { nextDate: string; nextToggle: boolean } {
  if (group === 'merah') {
    const days = toggle ? 4 : 3;
    return { nextDate: addDaysIso(visitDate, days), nextToggle: !toggle };
  }
  if (group === 'hijau') {
    return { nextDate: addMonthsIso(visitDate, 3), nextToggle: toggle };
  }
  return { nextDate: addMonthsIso(visitDate, 1), nextToggle: toggle };
}

interface JaminContextValue extends PersistedState {
  activePatient: PatientRecord;
  activeTicket?: TicketRecord;
  visiblePatients: PatientRecord[];
  visibleTickets: TicketRecord[];
  unreadNotificationsCount: number;
  timePlaying: boolean;
  setTimePlaying: (playing: boolean) => void;
  setRole: (role: UserRole) => void;
  setAssignedCompanion: (name: string) => void;
  toggleTheme: () => void;
  setEasyMode: (value: boolean) => void;
  setLite2DMode: (value: boolean) => void;
  setCurrentDate: (iso: string) => void;
  stepNextDay: () => void;
  resetTimeMachine: () => void;
  selectActivePatient: (patientId: string) => void;
  selectActiveTicket: (ticketId: string) => void;
  reportCekResult: (
    patientId: string,
    result: CekResult,
    nonaktifDetails?: NonaktifReportDetails
  ) => TicketRecord | null;
  toggleChecklistItem: (ticketId: string, itemId: string) => void;
  advanceTicketStage: (
    ticketId: string,
    stage: TicketRecord['currentStage']
  ) => void;
  addTicketNote: (ticketId: string, note: string) => void;
  requestCallPendamping: (ticketId: string) => void;
  requestCoordinatorHelp: (ticketId: string) => void;
  escalateTicket: (ticketId: string) => void;
  recordDecision: (
    ticketId: string,
    outcome: 'disetujui' | 'ditolak',
    note: string
  ) => { ok: boolean; error?: string };
  updateTicketRoutes: (ticketId: string, routes: RouteId[]) => void;
  reportDataTask: (patientId: string, taskId: string) => void;
  confirmDataTask: (patientId: string, taskId: string) => void;
  addAlarm: (alarm: Omit<AlarmSchedule, 'id'>) => void;
  updateAlarm: (alarm: AlarmSchedule) => void;
  deleteAlarm: (alarmId: string) => void;
  snoozeAlarm: (alarmId: string, days: number) => void;
  sendMessage: (patientId: string, text: string, ticketId?: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetAllDemoData: () => void;
  // Presentation temporary copy management
  startPresentationSession: () => void;
  applyPresentationStep: (stepKey: string) => void;
  endPresentationSession: () => void;
  presentationBackupSummary: {
    beforeNonaktif: number;
    beforeActiveComplete: number;
    beforeOpenTickets: number;
  } | null;
  // Global overlays
  detailPayload: CardDetailPayload | null;
  openDetail: (payload: CardDetailPayload) => void;
  closeDetail: () => void;
  emergencyOpen: boolean;
  setEmergencyOpen: (open: boolean) => void;
  notificationsOpen: boolean;
  setNotificationsOpen: (open: boolean) => void;
  timeDrawerOpen: boolean;
  setTimeDrawerOpen: (open: boolean) => void;
  presentationOpen: boolean;
  setPresentationOpen: (open: boolean) => void;
  demoSettingsOpen: boolean;
  setDemoSettingsOpen: (open: boolean) => void;
  navigateFnRef: React.MutableRefObject<((route: PageRoute) => void) | null>;
}

const JaminContext = createContext<JaminContextValue | null>(null);

export const JaminProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<PersistedState>(loadState);
  const [timePlaying, setTimePlaying] = useState(false);
  const [detailPayload, setDetailPayload] = useState<CardDetailPayload | null>(null);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [timeDrawerOpen, setTimeDrawerOpen] = useState(false);
  const [presentationOpen, setPresentationOpen] = useState(false);
  const [demoSettingsOpen, setDemoSettingsOpen] = useState(false);
  const navigateFnRef = useRef<((route: PageRoute) => void) | null>(null);

  // Snapshot before time-machine changes so Reset restores everything cleanly
  const timeSnapshotRef = useRef<TimeSnapshot | null>(null);

  // Snapshot before presentation demo so temporary demo never pollutes user's real data
  const presentationBackupRef = useRef<PersistedState | null>(null);
  const [presentationBackupSummary, setPresentationBackupSummary] = useState<{
    beforeNonaktif: number;
    beforeActiveComplete: number;
    beforeOpenTickets: number;
  } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (state.easyMode) {
      root.classList.add('easy-mode');
    } else {
      root.classList.remove('easy-mode');
    }
  }, [state.theme, state.easyMode]);

  // Persist to localStorage (only when NOT in presentation temporary session)
  useEffect(() => {
    if (presentationBackupRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const applyDateTriggers = useCallback(
    (prev: PersistedState, newDate: string): PersistedState => {
      const newNotifs: AppNotification[] = [];
      const newKeys = new Set(prev.triggeredDateKeys);

      // 1. Recurring appointments: move past visits to visitHistory and schedule next
      const updatedPatients = prev.patients.map((p) => {
        if (diffDays(newDate, p.nextVisitDate) >= 0) return p;

        let nextDate = p.nextVisitDate;
        let toggle = Boolean(p.visitStepToggle);
        const addedHistory = [...p.visitHistory];
        let guard = 0;

        while (diffDays(newDate, nextDate) < 0 && guard < 80) {
          guard++;
          const pastDate = nextDate;
          if (!addedHistory.some((h) => h.date === pastDate)) {
            addedHistory.unshift({
              id: `vh-${p.id}-${pastDate}`,
              date: pastDate,
              time: p.nextVisitTime,
              note:
                p.group === 'merah'
                  ? 'Jadwal terapi rutin telah lewat (berulang 2 kali seminggu).'
                  : 'Jadwal kontrol berkala telah lewat (berulang bulanan).',
            });
          }
          const adv = advanceRecurringDate(nextDate, p.group, toggle);
          nextDate = adv.nextDate;
          toggle = adv.nextToggle;
        }

        const key = `visit-${p.id}-${nextDate}`;
        if (!newKeys.has(key) && p.id === prev.activePatientId) {
          newKeys.add(key);
          newNotifs.push({
            id: `notif-tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: `Jadwal berikutnya ${p.nickname}: ${formatDateId(nextDate)}`,
            message: `Kunjungan sebelumnya telah dipindahkan ke riwayat. Jadwal ${
              p.group === 'merah' ? 'terapi rutin (2 kali seminggu)' : 'kontrol berkala (bulanan)'
            } berikutnya sudah muncul.`,
            date: newDate,
            severity: 'info',
            read: false,
            targetRoute: 'jamin-cek',
            patientId: p.id,
            createdByTimeMachine: true,
          });
        }

        return {
          ...p,
          nextVisitDate: nextDate,
          visitStepToggle: toggle,
          visitHistory: addedHistory.slice(0, 12),
        };
      });

      // 2. Recurring alarms
      const updatedAlarms = prev.alarms.map((alm) => {
        if (!alm.enabled) return alm;
        const effectiveVisit =
          alm.snoozedUntil && alm.snoozedUntil > alm.visitDate
            ? alm.snoozedUntil
            : alm.visitDate;
        const patient = updatedPatients.find((p) => p.id === alm.patientId);
        let nextVisit = alm.visitDate;
        let nextSnooze = alm.snoozedUntil;
        const rec =
          alm.recurrence ??
          (patient?.group === 'merah' ? 'dua_kali_seminggu' : 'bulanan');

        if (diffDays(newDate, effectiveVisit) < 0 && rec !== 'sekali') {
          let toggle = false;
          let guard = 0;
          while (diffDays(newDate, nextVisit) < 0 && guard < 80) {
            guard++;
            if (rec === 'dua_kali_seminggu') {
              nextVisit = addDaysIso(nextVisit, toggle ? 4 : 3);
              toggle = !toggle;
            } else {
              nextVisit = addMonthsIso(nextVisit, 1);
            }
          }
          nextSnooze = undefined;
        }

        const checkDate =
          nextSnooze && nextSnooze > nextVisit ? nextSnooze : nextVisit;
        const daysLeft = diffDays(newDate, checkDate);
        const key = `alarm-${alm.id}-${checkDate}`;
        if (
          daysLeft >= 0 &&
          daysLeft <= alm.reminderDaysBefore &&
          !newKeys.has(key)
        ) {
          newKeys.add(key);
          newNotifs.push({
            id: `notif-tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: `Pengingat Alarm: ${alm.title}`,
            message: `${patient?.nickname ?? 'Pasien'} dijadwalkan ${formatDateId(
              checkDate
            )} (${daysLeft === 0 ? 'hari ini' : `${daysLeft} hari lagi`}).`,
            date: newDate,
            severity: daysLeft < 3 ? 'danger' : 'info',
            read: false,
            targetRoute: 'jamin-cek',
            patientId: alm.patientId,
            createdByTimeMachine: true,
          });
        }

        return { ...alm, visitDate: nextVisit, snoozedUntil: nextSnooze };
      });

      // 3. Overdue open tickets
      prev.tickets.forEach((t) => {
        if (!isTicketClosed(t)) {
          const overdue = diffDays(newDate, t.deadline) < 0;
          const key = `overdue-${t.id}`;
          if (overdue && !newKeys.has(key)) {
            newKeys.add(key);
            newNotifs.push({
              id: `notif-tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title: `Tiket ${t.id} (${t.caseCode}) melewati tenggat`,
              message: `Batas waktu ${formatDateId(t.deadline)} terlewati. Perlu tindak lanjut segera di Ruang Pendamping.`,
              date: newDate,
              severity: 'danger',
              read: false,
              targetRoute: 'ruang-pendamping',
              patientId: t.patientId,
              ticketId: t.id,
              createdByTimeMachine: true,
            });
          }
        }
      });

      // 4. 6-month inactive crossing
      updatedPatients.forEach((p) => {
        if (p.status === 'nonaktif' && p.inactiveSince && !p.inactiveUnknown) {
          const months = inactiveMonthsOrNull(p.inactiveSince, newDate, false);
          const key = `sixmo-${p.id}`;
          if (months !== null && months > 6 && !newKeys.has(key)) {
            newKeys.add(key);
            newNotifs.push({
              id: `notif-tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title: `${p.caseCode} melewati batas 6 bulan nonaktif`,
              message: `Durasi nonaktif kini ${formatDecimalId(months)} bulan. Jalur A tidak tersedia, alihkan ke Jalur C (Jaminan lain).`,
              date: newDate,
              severity: 'warning',
              read: false,
              targetRoute: 'jamin-urus',
              patientId: p.id,
              createdByTimeMachine: true,
            });
          }
        }
      });

      return {
        ...prev,
        currentDate: newDate,
        patients: updatedPatients,
        alarms: updatedAlarms,
        notifications:
          newNotifs.length > 0
            ? [...newNotifs, ...prev.notifications].slice(0, 50)
            : prev.notifications,
        triggeredDateKeys: Array.from(newKeys),
      };
    },
    []
  );

  const ensureTimeSnapshot = (prev: PersistedState) => {
    if (!timeSnapshotRef.current) {
      timeSnapshotRef.current = {
        patients: cloneData(prev.patients),
        tickets: cloneData(prev.tickets),
        alarms: cloneData(prev.alarms),
        notifications: cloneData(prev.notifications),
        triggeredDateKeys: [...prev.triggeredDateKeys],
        currentDate: prev.currentDate,
      };
    }
  };

  const setCurrentDate = useCallback(
    (iso: string) => {
      const clamped = iso < TIME_START ? TIME_START : iso > TIME_END ? TIME_END : iso;
      setState((prev) => {
        ensureTimeSnapshot(prev);
        if (clamped < prev.currentDate && timeSnapshotRef.current) {
          // Rewind cleanly from baseline snapshot up to clamped date
          const base: PersistedState = {
            ...prev,
            patients: cloneData(timeSnapshotRef.current.patients),
            tickets: cloneData(timeSnapshotRef.current.tickets),
            alarms: cloneData(timeSnapshotRef.current.alarms),
            notifications: cloneData(timeSnapshotRef.current.notifications),
            triggeredDateKeys: [...timeSnapshotRef.current.triggeredDateKeys],
            currentDate: timeSnapshotRef.current.currentDate,
          };
          return clamped === TIME_START ? base : applyDateTriggers(base, clamped);
        }
        return applyDateTriggers(prev, clamped);
      });
    },
    [applyDateTriggers]
  );

  const stepNextDay = useCallback(() => {
    setState((prev) => {
      ensureTimeSnapshot(prev);
      const next = addDaysIso(prev.currentDate, 1);
      if (next > TIME_END) {
        setTimePlaying(false);
        return prev;
      }
      return applyDateTriggers(prev, next);
    });
  }, [applyDateTriggers]);

  useEffect(() => {
    if (!timePlaying) return;
    const id = window.setInterval(() => {
      stepNextDay();
    }, 650);
    return () => window.clearInterval(id);
  }, [timePlaying, stepNextDay]);

  const resetTimeMachine = useCallback(() => {
    setTimePlaying(false);
    setState((prev) => {
      if (timeSnapshotRef.current) {
        const snap = timeSnapshotRef.current;
        timeSnapshotRef.current = null;
        return {
          ...prev,
          currentDate: TIME_START,
          patients: cloneData(snap.patients),
          tickets: cloneData(snap.tickets),
          alarms: cloneData(snap.alarms),
          notifications: snap.notifications.filter((n) => !n.createdByTimeMachine),
          triggeredDateKeys: snap.triggeredDateKeys,
        };
      }
      return {
        ...prev,
        currentDate: TIME_START,
        notifications: prev.notifications.filter((n) => !n.createdByTimeMachine),
      };
    });
  }, []);

  // Role-scoped patients & tickets
  const visiblePatients = useMemo(() => {
    if (state.role === 'koordinator') return state.patients;
    if (state.role === 'pendamping') {
      return state.patients.filter((p) => p.companion === state.assignedCompanion);
    }
    const own = state.patients.find((p) => p.id === state.activePatientId);
    return own ? [own] : [state.patients[0]];
  }, [state.patients, state.role, state.assignedCompanion, state.activePatientId]);

  const visibleTickets = useMemo(() => {
    const allowedIds = new Set(visiblePatients.map((p) => p.id));
    return state.tickets.filter((t) => allowedIds.has(t.patientId));
  }, [state.tickets, visiblePatients]);

  const activePatient = useMemo(
    () =>
      state.patients.find((p) => p.id === state.activePatientId) ??
      state.patients[0],
    [state.patients, state.activePatientId]
  );

  const activeTicket = useMemo(() => {
    const byId = state.tickets.find((t) => t.id === state.activeTicketId);
    if (byId && byId.patientId === activePatient.id) return byId;
    const forPatient = state.tickets.find((t) => t.patientId === activePatient.id);
    if (forPatient) return forPatient;
    return state.role === 'pasien' ? undefined : byId;
  }, [state.tickets, state.activeTicketId, activePatient.id, state.role]);

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const setRole = useCallback((role: UserRole) => {
    setState((prev) => {
      if (role === 'pendamping') {
        const assigned = prev.patients.filter(
          (p) => p.companion === prev.assignedCompanion
        );
        const keep = assigned.some((p) => p.id === prev.activePatientId);
        const nextPatient = keep ? prev.activePatientId : assigned[0]?.id ?? prev.activePatientId;
        const matchingTicket = prev.tickets.find((t) => t.patientId === nextPatient);
        return {
          ...prev,
          role,
          activePatientId: nextPatient,
          activeTicketId: matchingTicket?.id ?? prev.activeTicketId,
        };
      }
      return { ...prev, role };
    });
  }, []);

  const setAssignedCompanion = useCallback((name: string) => {
    setState((prev) => {
      const assigned = prev.patients.filter((p) => p.companion === name);
      const nextPatient = assigned[0]?.id ?? prev.activePatientId;
      const matchingTicket = prev.tickets.find((t) => t.patientId === nextPatient);
      return {
        ...prev,
        assignedCompanion: name,
        activePatientId: nextPatient,
        activeTicketId: matchingTicket?.id ?? prev.activeTicketId,
      };
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const setEasyMode = useCallback((value: boolean) => {
    setState((prev) => ({ ...prev, easyMode: value }));
  }, []);

  const setLite2DMode = useCallback((value: boolean) => {
    setState((prev) => ({ ...prev, lite2DMode: value }));
  }, []);

  const selectActivePatient = useCallback((patientId: string) => {
    setState((prev) => {
      const matchingTicket = prev.tickets.find((t) => t.patientId === patientId);
      return {
        ...prev,
        activePatientId: patientId,
        activeTicketId: matchingTicket ? matchingTicket.id : prev.activeTicketId,
      };
    });
  }, []);

  const selectActiveTicket = useCallback((ticketId: string) => {
    setState((prev) => {
      const ticket = prev.tickets.find((t) => t.id === ticketId);
      return {
        ...prev,
        activeTicketId: ticketId,
        activePatientId: ticket ? ticket.patientId : prev.activePatientId,
      };
    });
  }, []);

  const reportCekResult = useCallback(
    (
      patientId: string,
      result: CekResult,
      nonaktifDetails?: NonaktifReportDetails
    ): TicketRecord | null => {
      let createdOrUpdated: TicketRecord | null = null;
      setState((prev) => {
        const patient = prev.patients.find((p) => p.id === patientId);
        if (!patient) return prev;
        const now = prev.currentDate;
        const actor = getActorLabel(prev.role, patient.nickname, patient.companion);

        if (result === 'aktif') {
          const allConfirmed = patient.dataTasks.every((t) => t.companionConfirmed);
          const updatedPatients = prev.patients.map((p) =>
            p.id === patientId
              ? {
                  ...p,
                  status: 'aktif' as const,
                  inactiveSince: undefined,
                  inactiveUnknown: false,
                  lastCheckedDate: now,
                  bottleneckStage: allConfirmed ? ('selesai' as const) : ('perbaikan' as const),
                }
              : p
          );
          return {
            ...prev,
            patients: updatedPatients,
            notifications: [
              {
                id: `notif-${Date.now()}`,
                title: `${patient.nickname} melaporkan Status Jaminan Aktif`,
                message: 'Pengingat jadwal berikutnya tetap aktif di JAMIN CEK.',
                date: now,
                severity: 'success',
                read: false,
                targetRoute: 'jamin-jaga',
                patientId,
              },
              ...prev.notifications,
            ],
          };
        }

        if (result === 'belum') {
          const updatedPatients = prev.patients.map((p) =>
            p.id === patientId
              ? {
                  ...p,
                  status: 'belum_cek' as const,
                  lastCheckedDate: now,
                  bottleneckStage: 'faskes' as const,
                }
              : p
          );
          return {
            ...prev,
            patients: updatedPatients,
            notifications: [
              {
                id: `notif-${Date.now()}`,
                title: `${patient.nickname} belum bisa cek mandiri`,
                message: `Pendamping ${patient.companion} diminta membantu memandu pengecekan.`,
                date: now,
                severity: 'warning',
                read: false,
                targetRoute: 'ruang-pendamping',
                patientId,
              },
              ...prev.notifications,
            ],
          };
        }

        // result === 'nonaktif' with mandatory pre-questions
        const inactiveUnknown = nonaktifDetails?.inactiveUnknown ?? false;
        const inactiveSince = inactiveUnknown
          ? undefined
          : nonaktifDetails?.inactiveSince ?? patient.inactiveSince ?? now;
        const reactivationHistory =
          nonaktifDetails?.reactivationHistory ??
          (patient.everReactivated ? 'pernah' : 'belum');
        const everReactivated = reactivationHistory === 'pernah';

        const updatedPatient: PatientRecord = {
          ...patient,
          status: 'nonaktif',
          inactiveSince,
          inactiveUnknown,
          everReactivated,
          reactivationHistory,
          lastCheckedDate: now,
        };

        const existingOpen = prev.tickets.find(
          (t) => t.patientId === patientId && !isTicketClosed(t)
        );
        const evaluation = evaluateRoutes(updatedPatient, now, existingOpen);
        const deadline = evaluation.isUrgentVisit
          ? addDaysIso(now, 2)
          : addDaysIso(now, 8);
        const bottleneckStage = evaluation.needsCompanionCheck
          ? 'kelurahan'
          : evaluation.defaultActiveRoutes.includes('C')
            ? 'jaminan'
            : 'kelurahan';

        const reportNote = evaluation.needsCompanionCheck
          ? 'Tanggal mulai nonaktif atau riwayat reaktivasi belum diketahui — perlu diperiksa pendamping (tidak dianggap 0 bulan).'
          : `Dilaporkan Nonaktif sejak ${formatDateId(inactiveSince ?? now)}, riwayat reaktivasi: ${
              everReactivated ? 'sudah pernah' : 'belum pernah'
            }.`;

        if (existingOpen) {
          const updatedTicket: TicketRecord = {
            ...existingOpen,
            activeRoutes: evaluation.defaultActiveRoutes,
            needsCompanionCheck: evaluation.needsCompanionCheck,
            escalated: existingOpen.escalated || evaluation.isUrgentVisit,
            bottleneckStage,
            activities: [
              ...existingOpen.activities,
              {
                id: `act-${Date.now()}`,
                date: now,
                actor,
                actorRole: prev.role,
                description: `${reportNote} Jalur: ${evaluation.defaultActiveRoutes.join(', ')}.`,
                status: 'warning',
              },
            ],
          };
          createdOrUpdated = updatedTicket;
          return {
            ...prev,
            activePatientId: patientId,
            activeTicketId: updatedTicket.id,
            patients: prev.patients.map((p) =>
              p.id === patientId
                ? { ...updatedPatient, bottleneckStage }
                : p
            ),
            tickets: prev.tickets.map((t) =>
              t.id === updatedTicket.id ? updatedTicket : t
            ),
            notifications: [
              {
                id: `notif-${Date.now()}`,
                title: `Tiket ${updatedTicket.id} diperbarui (${updatedPatient.caseCode})`,
                message: reportNote,
                date: now,
                severity: evaluation.isUrgentVisit ? 'danger' : 'warning',
                read: false,
                targetRoute: 'jamin-urus',
                patientId,
                ticketId: updatedTicket.id,
              },
              ...prev.notifications,
            ],
          };
        }

        const maxNum = prev.tickets.reduce((max, t) => {
          const n = Number(t.id.replace(/\D/g, ''));
          return Number.isFinite(n) && n > max ? n : max;
        }, 25);
        const newId = `J-${String(maxNum + 1).padStart(3, '0')}`;

        const newTicket: TicketRecord = {
          id: newId,
          patientId,
          caseCode: updatedPatient.caseCode,
          patientNickname: updatedPatient.nickname,
          district: updatedPatient.district,
          group: updatedPatient.group,
          companion: updatedPatient.companion,
          createdAt: now,
          deadline,
          status: 'terbuka',
          currentStage: 'Uji kelayakan',
          bottleneckStage,
          activeRoutes: evaluation.defaultActiveRoutes,
          routeARejected: false,
          needsCompanionCheck: evaluation.needsCompanionCheck,
          checklist: [
            { id: 'ktp-kk', label: 'KTP dan KK', checked: false },
            { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: false },
            { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: false },
            { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: false },
            { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: false },
          ],
          activities: [
            {
              id: `act-${Date.now()}`,
              date: now,
              actor,
              actorRole: prev.role,
              description: `Tiket ${newId} dibuka. ${reportNote}`,
              status: 'warning',
            },
          ],
          notes: [],
          escalated: evaluation.isUrgentVisit,
          coordinatorRequested:
            evaluation.needsCompanionCheck ||
            evaluation.defaultActiveRoutes.includes('C'),
          callRequested: false,
        };
        createdOrUpdated = newTicket;

        return {
          ...prev,
          activePatientId: patientId,
          activeTicketId: newId,
          patients: prev.patients.map((p) =>
            p.id === patientId
              ? { ...updatedPatient, bottleneckStage }
              : p
          ),
          tickets: [newTicket, ...prev.tickets],
          notifications: [
            {
              id: `notif-${Date.now()}`,
              title: `Tiket baru ${newId} (${updatedPatient.caseCode})`,
              message: reportNote,
              date: now,
              severity: evaluation.isUrgentVisit ? 'danger' : 'warning',
              read: false,
              targetRoute: 'ruang-pendamping',
              patientId,
              ticketId: newId,
            },
            ...prev.notifications,
          ],
        };
      });
      return createdOrUpdated;
    },
    []
  );

  const toggleChecklistItem = useCallback((ticketId: string, itemId: string) => {
    setState((prev) => {
      const targetTicket = prev.tickets.find((t) => t.id === ticketId);
      const nextChecked = !(
        targetTicket?.checklist.find((i) => i.id === itemId)?.checked ?? false
      );
      return {
        ...prev,
        tickets: prev.tickets.map((t) => {
          if (t.id !== ticketId) return t;
          const nextChecklist = t.checklist.map((item) =>
            item.id === itemId ? { ...item, checked: nextChecked } : item
          );
          const actor = getActorLabel(prev.role, t.patientNickname, t.companion);
          const toggled = nextChecklist.find((i) => i.id === itemId);
          return {
            ...t,
            checklist: nextChecklist,
            status: t.status === 'terbuka' ? 'diproses' : t.status,
            activities: [
              ...t.activities,
              {
                id: `act-${Date.now()}`,
                date: prev.currentDate,
                actor,
                actorRole: prev.role,
                description: `Dokumen "${toggled?.label ?? itemId}" ditandai ${
                  nextChecked ? 'sudah siap' : 'belum siap'
                }.`,
                status: nextChecked ? 'done' : 'pending',
              },
            ],
          };
        }),
        // Single shared state: keep "Bukti kondisi keluarga" (bukti-keluarga <-> task-2) synchronized
        patients:
          itemId === 'bukti-keluarga' && targetTicket
            ? prev.patients.map((p) =>
                p.id === targetTicket.patientId
                  ? {
                      ...p,
                      dataTasks: p.dataTasks.map((dt) =>
                        dt.id === 'task-2'
                          ? {
                              ...dt,
                              patientReported: nextChecked,
                              companionConfirmed:
                                nextChecked && prev.role !== 'pasien'
                                  ? true
                                  : nextChecked
                                    ? dt.companionConfirmed
                                    : false,
                              updatedAt: prev.currentDate,
                            }
                          : dt
                      ),
                    }
                  : p
              )
            : prev.patients,
      };
    });
  }, []);

  const advanceTicketStage = useCallback(
    (ticketId: string, stage: TicketRecord['currentStage']) => {
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) => {
          if (t.id !== ticketId) return t;
          const actor = getActorLabel(prev.role, t.patientNickname, t.companion);
          const bottleneckStage =
            stage === 'Usulkan'
              ? 'keputusan'
              : stage === 'Rapikan berkas'
                ? 'faskes'
                : t.bottleneckStage;
          return {
            ...t,
            currentStage: stage,
            status: isTicketClosed(t) ? t.status : 'diproses',
            bottleneckStage,
            activities: [
              ...t.activities,
              {
                id: `act-${Date.now()}`,
                date: prev.currentDate,
                actor,
                actorRole: prev.role,
                description: `Tahap tiket diperbarui menjadi "${stage}".`,
                status: 'done',
              },
            ],
          };
        }),
        patients: prev.patients.map((p) => {
          const t = prev.tickets.find((tk) => tk.id === ticketId);
          if (!t || p.id !== t.patientId) return p;
          return stage === 'Usulkan' && p.status !== 'aktif'
            ? { ...p, bottleneckStage: 'keputusan' }
            : p;
        }),
      }));
    },
    []
  );

  const addTicketNote = useCallback((ticketId: string, note: string) => {
    const trimmed = note.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        const actor = getActorLabel(prev.role, t.patientNickname, t.companion);
        return {
          ...t,
          notes: [...t.notes, `${formatDateId(prev.currentDate)} (${actor}): ${trimmed}`],
          activities: [
            ...t.activities,
            {
              id: `act-${Date.now()}`,
              date: prev.currentDate,
              actor,
              actorRole: prev.role,
              description: `Catatan ditambahkan: ${trimmed}`,
              status: 'pending',
            },
          ],
        };
      }),
    }));
  }, []);

  const requestCallPendamping = useCallback((ticketId: string) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        const actor = getActorLabel(prev.role, t.patientNickname, t.companion);
        return {
          ...t,
          callRequested: true,
          activities: [
            ...t.activities,
            {
              id: `act-${Date.now()}`,
              date: prev.currentDate,
              actor,
              actorRole: prev.role,
              description: `Permintaan panggilan ke pendamping ${t.companion} dicatat.`,
              status: 'pending',
            },
          ],
        };
      }),
    }));
  }, []);

  const requestCoordinatorHelp = useCallback((ticketId: string) => {
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
      const actor = target
        ? getActorLabel(prev.role, target.patientNickname, target.companion)
        : 'Koordinator';
      return {
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                coordinatorRequested: true,
                activities: [
                  ...t.activities,
                  {
                    id: `act-${Date.now()}`,
                    date: prev.currentDate,
                    actor,
                    actorRole: prev.role,
                    description: 'Meminta bantuan koordinator wilayah untuk tiket ini.',
                    status: 'warning',
                  },
                ],
              }
            : t
        ),
        notifications: target
          ? [
              {
                id: `notif-${Date.now()}`,
                title: `Bantuan koordinator diminta (${target.id})`,
                message: `${target.companion} membutuhkan dukungan untuk ${target.caseCode}.`,
                date: prev.currentDate,
                severity: 'warning',
                read: false,
                targetRoute: 'ruang-pendamping',
                patientId: target.patientId,
                ticketId: target.id,
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      };
    });
  }, []);

  const escalateTicket = useCallback((ticketId: string) => {
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
      const actor = target
        ? getActorLabel(prev.role, target.patientNickname, target.companion)
        : 'Koordinator';
      return {
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                escalated: true,
                activeRoutes: t.activeRoutes.includes('D')
                  ? t.activeRoutes
                  : [...t.activeRoutes, 'D'],
                activities: [
                  ...t.activities,
                  {
                    id: `act-${Date.now()}`,
                    date: prev.currentDate,
                    actor,
                    actorRole: prev.role,
                    description: 'Eskalasi darurat aktif. Pastikan pasien tetap berangkat berobat.',
                    status: 'warning',
                  },
                ],
              }
            : t
        ),
        notifications: target
          ? [
              {
                id: `notif-${Date.now()}`,
                title: `Eskalasi Darurat Tiket ${target.id}`,
                message: `${target.caseCode} ditandai prioritas mendesak. Tetap berangkat berobat sesuai jadwal.`,
                date: prev.currentDate,
                severity: 'danger',
                read: false,
                targetRoute: 'jamin-urus',
                patientId: target.patientId,
                ticketId: target.id,
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      };
    });
  }, []);

  const updateTicketRoutes = useCallback((ticketId: string, routes: RouteId[]) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        const actor = getActorLabel(prev.role, t.patientNickname, t.companion);
        return {
          ...t,
          activeRoutes: routes,
          activities: [
            ...t.activities,
            {
              id: `act-${Date.now()}`,
              date: prev.currentDate,
              actor,
              actorRole: prev.role,
              description: `Jalur pendampingan diperbarui menjadi: ${routes.join(', ')}.`,
              status: 'pending',
            },
          ],
        };
      }),
    }));
  }, []);

  const recordDecision = useCallback(
    (
      ticketId: string,
      outcome: 'disetujui' | 'ditolak',
      note: string
    ): { ok: boolean; error?: string } => {
      let result: { ok: boolean; error?: string } = { ok: true };
      setState((prev) => {
        if (prev.role !== 'koordinator') {
          result = {
            ok: false,
            error: 'Hanya peran Koordinator yang dapat mencatat Simulasi keputusan.',
          };
          return prev;
        }
        const ticket = prev.tickets.find((t) => t.id === ticketId);
        if (!ticket) {
          result = { ok: false, error: 'Tiket tidak ditemukan.' };
          return prev;
        }

        if (outcome === 'disetujui') {
          const readiness = getApprovalReadiness(ticket);
          if (!readiness.ready) {
            result = {
              ok: false,
              error: `Belum bisa menyetujui: ${readiness.missing.join('; ')}`,
            };
            return prev;
          }
        }

        const patient = prev.patients.find((p) => p.id === ticket.patientId);
        const now = prev.currentDate;
        const actor = getActorLabel('koordinator', ticket.patientNickname, ticket.companion);

        const cleanNote =
          note.trim() ||
          (outcome === 'disetujui'
            ? 'Pengajuan disetujui pada simulasi keputusan. Jalur A selesai, Jalur B dilanjutkan di JAMIN JAGA, dan Jalur C tidak diperlukan.'
            : 'Jalur A ditolak pada simulasi keputusan. Jalur C (Jaminan lain) dibuka otomatis.');

        if (outcome === 'disetujui') {
          return {
            ...prev,
            tickets: prev.tickets.map((t) =>
              t.id === ticketId
                ? {
                    ...t,
                    status: 'ditutup_disetujui',
                    currentStage: 'Selesaikan',
                    bottleneckStage: 'perbaikan',
                    activeRoutes: ['B'],
                    needsCompanionCheck: false,
                    decision: {
                      outcome: 'disetujui',
                      decidedAt: now,
                      decidedBy: actor,
                      note: cleanNote,
                    },
                    activities: [
                      ...t.activities,
                      {
                        id: `act-${Date.now()}`,
                        date: now,
                        actor,
                        actorRole: 'koordinator',
                        description: `Simulasi keputusan — Disetujui: ${cleanNote}`,
                        status: 'done',
                      },
                    ],
                  }
                : t
            ),
            patients: prev.patients.map((p) =>
              p.id === ticket.patientId
                ? {
                    ...p,
                    status: 'pulih',
                    everReactivated:
                      ticket.activeRoutes.includes('A') ? true : p.everReactivated,
                    reactivationHistory:
                      ticket.activeRoutes.includes('A') ? 'pernah' : p.reactivationHistory,
                    inactiveSince: undefined,
                    inactiveUnknown: false,
                    bottleneckStage: 'perbaikan',
                  }
                : p
            ),
            notifications: [
              {
                id: `notif-${Date.now()}`,
                title: `Simulasi keputusan: ${ticket.id} Disetujui`,
                message: `Status Jaminan ${patient?.caseCode ?? ''} kini Pulih. Lanjutkan perbaikan data di JAMIN JAGA.`,
                date: now,
                severity: 'success',
                read: false,
                targetRoute: 'jamin-jaga',
                patientId: ticket.patientId,
                ticketId: ticket.id,
              },
              ...prev.notifications,
            ],
          };
        }

        const nextRoutes = Array.from(
          new Set<RouteId>([
            ...ticket.activeRoutes.filter((r) => r !== 'A'),
            'C',
            'B',
          ])
        );
        return {
          ...prev,
          tickets: prev.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: 'ditutup_ditolak',
                  currentStage: 'Selesaikan',
                  bottleneckStage: 'jaminan',
                  routeARejected: true,
                  needsCompanionCheck: false,
                  activeRoutes: nextRoutes,
                  decision: {
                    outcome: 'ditolak',
                    decidedAt: now,
                    decidedBy: actor,
                    note: cleanNote,
                  },
                  activities: [
                    ...t.activities,
                    {
                      id: `act-${Date.now()}`,
                      date: now,
                      actor,
                      actorRole: 'koordinator',
                      description: `Simulasi keputusan — Ditolak: ${cleanNote}`,
                      status: 'warning',
                    },
                  ],
                }
              : t
          ),
          patients: prev.patients.map((p) =>
            p.id === ticket.patientId
              ? { ...p, status: 'nonaktif', bottleneckStage: 'jaminan' }
              : p
          ),
          notifications: [
            {
              id: `notif-${Date.now()}`,
              title: `Simulasi keputusan: ${ticket.id} Ditolak`,
              message: `Jalur A ditolak untuk ${patient?.caseCode ?? ''}. Jalur C (Jaminan lain) kini aktif.`,
              date: now,
              severity: 'warning',
              read: false,
              targetRoute: 'jamin-urus',
              patientId: ticket.patientId,
              ticketId: ticket.id,
            },
            ...prev.notifications,
          ],
        };
      });
      return result;
    },
    []
  );

  const reportDataTask = useCallback((patientId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id === patientId
          ? {
              ...p,
              dataTasks: p.dataTasks.map((t) =>
                t.id === taskId
                  ? { ...t, patientReported: true, updatedAt: prev.currentDate }
                  : t
              ),
            }
          : p
      ),
      // Keep shared "Bukti kondisi keluarga" checklist synchronized with JAMIN JAGA task-2
      tickets:
        taskId === 'task-2'
          ? prev.tickets.map((tk) =>
              tk.patientId === patientId && !isTicketClosed(tk)
                ? {
                    ...tk,
                    checklist: tk.checklist.map((c) =>
                      c.id === 'bukti-keluarga' ? { ...c, checked: true } : c
                    ),
                  }
                : tk
            )
          : prev.tickets,
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: 'Laporan perbaikan data masuk',
          message: 'Menunggu konfirmasi pendamping di JAMIN JAGA.',
          date: prev.currentDate,
          severity: 'info',
          read: false,
          targetRoute: 'jamin-jaga',
          patientId,
        },
        ...prev.notifications,
      ],
    }));
  }, []);

  const confirmDataTask = useCallback((patientId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      patients: prev.patients.map((p) => {
        if (p.id !== patientId) return p;
        const nextTasks = p.dataTasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                patientReported: true,
                companionConfirmed: true,
                updatedAt: prev.currentDate,
              }
            : t
        );
        const allDone = nextTasks.every((t) => t.companionConfirmed);
        return {
          ...p,
          dataTasks: nextTasks,
          status: allDone ? ('aktif' as const) : p.status,
          bottleneckStage: allDone ? ('selesai' as const) : p.bottleneckStage,
        };
      }),
      // Keep shared "Bukti kondisi keluarga" checklist synchronized with JAMIN JAGA task-2
      tickets:
        taskId === 'task-2'
          ? prev.tickets.map((tk) =>
              tk.patientId === patientId
                ? {
                    ...tk,
                    checklist: tk.checklist.map((c) =>
                      c.id === 'bukti-keluarga' ? { ...c, checked: true } : c
                    ),
                  }
                : tk
            )
          : prev.tickets,
    }));
  }, []);

  const addAlarm = useCallback((alarm: Omit<AlarmSchedule, 'id'>) => {
    setState((prev) => ({
      ...prev,
      alarms: [{ ...alarm, id: `alm-${Date.now()}` }, ...prev.alarms],
    }));
  }, []);

  const updateAlarm = useCallback((alarm: AlarmSchedule) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((a) => (a.id === alarm.id ? alarm : a)),
    }));
  }, []);

  const deleteAlarm = useCallback((alarmId: string) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.filter((a) => a.id !== alarmId),
    }));
  }, []);

  const snoozeAlarm = useCallback((alarmId: string, days: number) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((a) =>
        a.id === alarmId
          ? { ...a, snoozedUntil: addDaysIso(prev.currentDate, days) }
          : a
      ),
    }));
  }, []);

  const sendMessage = useCallback(
    (patientId: string, text: string, ticketId?: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setState((prev) => {
        const patient = prev.patients.find((p) => p.id === patientId);
        const senderName =
          prev.role === 'pasien'
            ? patient?.nickname ?? 'Pasien'
            : prev.role === 'pendamping'
              ? patient?.companion ?? prev.assignedCompanion
              : 'Koordinator';
        const nowTime = new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        });
        const newMsg: ChatMessage = {
          id: `msg-${Date.now()}`,
          patientId,
          ticketId,
          senderRole: prev.role,
          senderName,
          text: trimmed,
          date: prev.currentDate,
          time: nowTime,
        };
        return {
          ...prev,
          messages: [...prev.messages, newMsg],
          notifications: [
            {
              id: `notif-${Date.now()}`,
              title: `Pesan baru dari ${senderName} (${prev.role})`,
              message: trimmed.slice(0, 80),
              date: prev.currentDate,
              severity: 'info',
              read: false,
              targetRoute:
                prev.role === 'pasien' ? 'ruang-pendamping' : 'jamin-urus',
              patientId,
              ticketId,
            },
            ...prev.notifications,
          ],
        };
      });
    },
    []
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const resetAllDemoData = useCallback(() => {
    setTimePlaying(false);
    timeSnapshotRef.current = null;
    presentationBackupRef.current = null;
    setPresentationBackupSummary(null);
    setState(DEFAULT_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  // --- Mode Presentasi Live Temporary Copy Flow ---
  const startPresentationSession = useCallback(() => {
    setTimePlaying(false);
    setState((prev) => {
      if (!presentationBackupRef.current) {
        presentationBackupRef.current = cloneData(prev);
        setPresentationBackupSummary({
          beforeNonaktif: prev.patients.filter((p) => p.status === 'nonaktif').length,
          beforeActiveComplete: prev.patients.filter(
            (p) =>
              p.status === 'aktif' &&
              p.dataTasks.every((t) => t.companionConfirmed)
          ).length,
          beforeOpenTickets: prev.tickets.filter((t) => !isTicketClosed(t)).length,
        });
      }
      // Prepare clean demo copy starting with Bu Rini aktif so transition is dramatic
      const base = cloneData(DEFAULT_STATE);
      base.role = 'pasien';
      base.activePatientId = 'p-01';
      base.activeTicketId = 'J-014';
      base.patients = base.patients.map((p) =>
        p.id === 'p-01'
          ? {
              ...p,
              status: 'aktif',
              inactiveSince: undefined,
              inactiveUnknown: false,
              bottleneckStage: 'faskes',
              dataTasks: p.dataTasks.map((t) => ({
                ...t,
                patientReported: false,
                companionConfirmed: false,
              })),
            }
          : p
      );
      base.tickets = base.tickets.filter((t) => t.id !== 'J-014');
      return base;
    });
  }, []);

  const applyPresentationStep = useCallback((stepKey: string) => {
    setState((prev) => {
      const next = cloneData(prev);
      const rini = next.patients.find((p) => p.id === 'p-01');
      if (!rini) return prev;

      const makeFreshTicket = (): TicketRecord => ({
        id: 'J-014',
        patientId: 'p-01',
        caseCode: 'K-001',
        patientNickname: 'Bu Rini',
        district: 'Kecamatan 1',
        group: 'merah',
        companion: 'Dita',
        createdAt: '2027-03-02',
        deadline: '2027-03-10',
        status: 'terbuka',
        currentStage: 'Uji kelayakan',
        bottleneckStage: 'kelurahan',
        activeRoutes: ['A', 'B', 'D'],
        routeARejected: false,
        checklist: [
          { id: 'ktp-kk', label: 'KTP dan KK', checked: false },
          { id: 'surat-faskes', label: 'Surat fasilitas kesehatan', checked: false },
          { id: 'surat-kelurahan', label: 'Surat kelurahan atau Dinsos', checked: false },
          { id: 'bukti-keluarga', label: 'Bukti kondisi keluarga', checked: false },
          { id: 'tanda-terima', label: 'Tanda terima pengajuan', checked: false },
        ],
        activities: [
          {
            id: 'demo-act-1',
            date: '2027-03-02',
            actor: 'Bu Rini (Pasien)',
            actorRole: 'pasien',
            description: 'Melaporkan status Nonaktif sejak 1 Maret 2027 (belum pernah reaktivasi).',
            status: 'warning',
          },
        ],
        notes: ['Demo Mode Presentasi'],
        escalated: true,
        coordinatorRequested: false,
        callRequested: false,
      });

      if (stepKey === 'alarm') {
        next.role = 'pasien';
        rini.status = 'aktif';
        rini.inactiveSince = undefined;
        rini.bottleneckStage = 'faskes';
        next.tickets = next.tickets.filter((t) => t.id !== 'J-014');
      } else if (stepKey === 'lapor-nonaktif' || stepKey === 'perisai-retak') {
        next.role = 'pasien';
        rini.status = 'nonaktif';
        rini.inactiveSince = '2027-03-01';
        rini.everReactivated = false;
        rini.bottleneckStage = 'kelurahan';
        if (!next.tickets.some((t) => t.id === 'J-014')) {
          next.tickets.unshift(makeFreshTicket());
        }
        next.activeTicketId = 'J-014';
      } else if (stepKey === 'tiket-terbuka') {
        next.role = 'pendamping';
        rini.status = 'nonaktif';
        rini.inactiveSince = '2027-03-01';
        if (!next.tickets.some((t) => t.id === 'J-014')) {
          next.tickets.unshift(makeFreshTicket());
        }
        const tk = next.tickets.find((t) => t.id === 'J-014')!;
        tk.status = 'diproses';
        tk.currentStage = 'Rapikan berkas';
        next.activeTicketId = 'J-014';
      } else if (stepKey === 'berkas-lengkap') {
        next.role = 'pendamping';
        rini.status = 'nonaktif';
        if (!next.tickets.some((t) => t.id === 'J-014')) {
          next.tickets.unshift(makeFreshTicket());
        }
        const tk = next.tickets.find((t) => t.id === 'J-014')!;
        tk.status = 'diproses';
        tk.currentStage = 'Usulkan';
        tk.bottleneckStage = 'keputusan';
        tk.checklist = tk.checklist.map((c) => ({ ...c, checked: true }));
        rini.bottleneckStage = 'keputusan';
        next.activeTicketId = 'J-014';
      } else if (stepKey === 'koordinator-setuju') {
        next.role = 'koordinator';
        if (!next.tickets.some((t) => t.id === 'J-014')) {
          next.tickets.unshift(makeFreshTicket());
        }
        const tk = next.tickets.find((t) => t.id === 'J-014')!;
        tk.checklist = tk.checklist.map((c) => ({ ...c, checked: true }));
        tk.status = 'ditutup_disetujui';
        tk.currentStage = 'Selesaikan';
        tk.activeRoutes = ['B'];
        tk.decision = {
          outcome: 'disetujui',
          decidedAt: '2027-03-02',
          decidedBy: 'Koordinator',
          note: 'Disetujui dalam Mode Presentasi. Jalur A Selesai, Jalur B dilanjutkan di JAGA, Jalur C Tidak diperlukan.',
        };
        rini.status = 'pulih';
        rini.inactiveSince = undefined;
        rini.bottleneckStage = 'perbaikan';
        next.activeTicketId = 'J-014';
      } else if (stepKey === 'data-konfirmasi') {
        next.role = 'pendamping';
        rini.dataTasks = rini.dataTasks.map((t) => ({
          ...t,
          patientReported: true,
          companionConfirmed: true,
        }));
        rini.status = 'aktif';
        rini.bottleneckStage = 'selesai';
      } else if (
        stepKey === 'perisai-pulih' ||
        stepKey === 'dasbor-berubah' ||
        stepKey === 'ringkasan'
      ) {
        next.role = stepKey === 'perisai-pulih' ? 'pasien' : 'koordinator';
        rini.dataTasks = rini.dataTasks.map((t) => ({
          ...t,
          patientReported: true,
          companionConfirmed: true,
        }));
        rini.status = 'aktif';
        rini.bottleneckStage = 'selesai';
      }
      return next;
    });
  }, []);

  const endPresentationSession = useCallback(() => {
    setPresentationOpen(false);
    if (presentationBackupRef.current) {
      const backup = presentationBackupRef.current;
      presentationBackupRef.current = null;
      setPresentationBackupSummary(null);
      setState(backup);
    }
  }, []);

  const value: JaminContextValue = {
    ...state,
    activePatient,
    activeTicket,
    visiblePatients,
    visibleTickets,
    unreadNotificationsCount,
    timePlaying,
    setTimePlaying,
    setRole,
    setAssignedCompanion,
    toggleTheme,
    setEasyMode,
    setLite2DMode,
    setCurrentDate,
    stepNextDay,
    resetTimeMachine,
    selectActivePatient,
    selectActiveTicket,
    reportCekResult,
    toggleChecklistItem,
    advanceTicketStage,
    addTicketNote,
    requestCallPendamping,
    requestCoordinatorHelp,
    escalateTicket,
    recordDecision,
    updateTicketRoutes,
    reportDataTask,
    confirmDataTask,
    addAlarm,
    updateAlarm,
    deleteAlarm,
    snoozeAlarm,
    sendMessage,
    markNotificationRead,
    markAllNotificationsRead,
    resetAllDemoData,
    startPresentationSession,
    applyPresentationStep,
    endPresentationSession,
    presentationBackupSummary,
    detailPayload,
    openDetail: setDetailPayload,
    closeDetail: () => setDetailPayload(null),
    emergencyOpen,
    setEmergencyOpen,
    notificationsOpen,
    setNotificationsOpen,
    timeDrawerOpen,
    setTimeDrawerOpen,
    presentationOpen,
    setPresentationOpen,
    demoSettingsOpen,
    setDemoSettingsOpen,
    navigateFnRef,
  };

  return <JaminContext.Provider value={value}>{children}</JaminContext.Provider>;
};

export function useJamin(): JaminContextValue {
  const ctx = useContext(JaminContext);
  if (!ctx) {
    throw new Error('useJamin harus digunakan di dalam JaminProvider');
  }
  return ctx;
}
