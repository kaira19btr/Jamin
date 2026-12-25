import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmSchedule,
  AppNotification,
  CardDetailPayload,
  CekResult,
  ChatMessage,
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
  diffDays,
  formatDateId,
  inactiveMonthsFrom,
} from '../utils/dateUtils';
import { evaluateRoutes } from '../utils/caseRules';

const STORAGE_KEY = 'jamin_command_center_v2';

interface PersistedState {
  role: UserRole;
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

const DEFAULT_STATE: PersistedState = {
  role: 'pasien',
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
  triggeredDateKeys: ['2027-03-01-init'],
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

interface JaminContextValue extends PersistedState {
  activePatient: PatientRecord;
  activeTicket?: TicketRecord;
  unreadNotificationsCount: number;
  timePlaying: boolean;
  setTimePlaying: (playing: boolean) => void;
  setRole: (role: UserRole) => void;
  toggleTheme: () => void;
  setEasyMode: (value: boolean) => void;
  setLite2DMode: (value: boolean) => void;
  setCurrentDate: (iso: string) => void;
  stepNextDay: () => void;
  resetTimeMachine: () => void;
  selectActivePatient: (patientId: string) => void;
  selectActiveTicket: (ticketId: string) => void;
  reportCekResult: (patientId: string, result: CekResult) => TicketRecord | null;
  toggleChecklistItem: (ticketId: string, itemId: string) => void;
  addTicketNote: (ticketId: string, note: string) => void;
  requestCallPendamping: (ticketId: string) => void;
  requestCoordinatorHelp: (ticketId: string) => void;
  escalateTicket: (ticketId: string) => void;
  recordDecision: (
    ticketId: string,
    outcome: 'disetujui' | 'ditolak',
    note: string
  ) => void;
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
  const navigateFnRef = useRef<((route: PageRoute) => void) | null>(null);

  // Sync theme & easy mode classes on <html>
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

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  // Date change effect: trigger reminders, overdue alerts, and 6-month limit warnings
  const applyDateTriggers = useCallback((prev: PersistedState, newDate: string): PersistedState => {
    const newNotifs: AppNotification[] = [];
    const newKeys = new Set(prev.triggeredDateKeys);

    // Check overdue open tickets
    prev.tickets.forEach((t) => {
      if (t.status === 'terbuka' || t.status === 'diproses') {
        const overdue = diffDays(newDate, t.deadline) < 0;
        const key = `overdue-${t.id}`;
        if (overdue && !newKeys.has(key)) {
          newKeys.add(key);
          newNotifs.push({
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: `Tiket ${t.id} (${t.patientNickname}) melewati batas waktu`,
            message: `Tenggat ${formatDateId(t.deadline)} terlewati. Perlu tindak lanjut segera di Ruang Pendamping.`,
            date: newDate,
            severity: 'danger',
            read: false,
            targetRoute: 'ruang-pendamping',
            patientId: t.patientId,
            ticketId: t.id,
          });
        }
      }
    });

    // Check 6-month inactive crossing
    prev.patients.forEach((p) => {
      if (p.inactiveSince && (p.status === 'nonaktif' || p.status === 'diproses')) {
        const months = inactiveMonthsFrom(p.inactiveSince, newDate);
        const key = `sixmo-${p.id}`;
        if (months > 6 && !newKeys.has(key)) {
          newKeys.add(key);
          newNotifs.push({
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: `${p.nickname} melewati batas 6 bulan nonaktif`,
            message: `Durasi nonaktif kini ${months} bulan. Jalur A tidak tersedia, alihkan ke Jalur C (Jaminan lain).`,
            date: newDate,
            severity: 'warning',
            read: false,
            targetRoute: 'jamin-urus',
            patientId: p.id,
          });
        }
      }
    });

    // Check alarms due within reminder window
    prev.alarms.forEach((alm) => {
      if (!alm.enabled) return;
      const effectiveVisit = alm.snoozedUntil && alm.snoozedUntil > alm.visitDate ? alm.snoozedUntil : alm.visitDate;
      const daysLeft = diffDays(newDate, effectiveVisit);
      const key = `alarm-${alm.id}-${effectiveVisit}`;
      if (daysLeft >= 0 && daysLeft <= alm.reminderDaysBefore && !newKeys.has(key)) {
        const patient = prev.patients.find((p) => p.id === alm.patientId);
        newKeys.add(key);
        newNotifs.push({
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: `Pengingat Alarm: ${alm.title}`,
          message: `${patient?.nickname ?? 'Pasien'} dijadwalkan berobat ${formatDateId(effectiveVisit)} (${daysLeft === 0 ? 'hari ini' : `${daysLeft} hari lagi`}).`,
          date: newDate,
          severity: daysLeft < 3 ? 'danger' : 'info',
          read: false,
          targetRoute: 'jamin-cek',
          patientId: alm.patientId,
        });
      }
    });

    if (newNotifs.length === 0) {
      return { ...prev, currentDate: newDate };
    }

    return {
      ...prev,
      currentDate: newDate,
      notifications: [...newNotifs, ...prev.notifications].slice(0, 40),
      triggeredDateKeys: Array.from(newKeys),
    };
  }, []);

  const setCurrentDate = useCallback(
    (iso: string) => {
      const clamped = iso < TIME_START ? TIME_START : iso > TIME_END ? TIME_END : iso;
      setState((prev) => applyDateTriggers(prev, clamped));
    },
    [applyDateTriggers]
  );

  const stepNextDay = useCallback(() => {
    setState((prev) => {
      const next = addDaysIso(prev.currentDate, 1);
      if (next > TIME_END) {
        setTimePlaying(false);
        return prev;
      }
      return applyDateTriggers(prev, next);
    });
  }, [applyDateTriggers]);

  // Mesin Waktu playback timer
  useEffect(() => {
    if (!timePlaying) return;
    const id = window.setInterval(() => {
      stepNextDay();
    }, 650);
    return () => window.clearInterval(id);
  }, [timePlaying, stepNextDay]);

  const resetTimeMachine = useCallback(() => {
    setTimePlaying(false);
    setState((prev) => ({
      ...prev,
      currentDate: TIME_START,
    }));
  }, []);

  const activePatient = useMemo(
    () => state.patients.find((p) => p.id === state.activePatientId) ?? state.patients[0],
    [state.patients, state.activePatientId]
  );

  const activeTicket = useMemo(() => {
    const byId = state.tickets.find((t) => t.id === state.activeTicketId);
    if (byId && byId.patientId === activePatient.id) return byId;
    const forPatient = state.tickets.find((t) => t.patientId === activePatient.id);
    return forPatient ?? byId;
  }, [state.tickets, state.activeTicketId, activePatient.id]);

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const setRole = useCallback((role: UserRole) => {
    setState((prev) => ({ ...prev, role }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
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
    (patientId: string, result: CekResult): TicketRecord | null => {
      let createdOrUpdated: TicketRecord | null = null;
      setState((prev) => {
        const patient = prev.patients.find((p) => p.id === patientId);
        if (!patient) return prev;

        const now = prev.currentDate;

        if (result === 'aktif') {
          const updatedPatients = prev.patients.map((p) =>
            p.id === patientId
              ? { ...p, status: 'aktif' as const, inactiveSince: undefined, lastCheckedDate: now }
              : p
          );
          const notif: AppNotification = {
            id: `notif-${Date.now()}`,
            title: `${patient.nickname} melaporkan status Aktif`,
            message: 'Pengingat bulan depan tetap dijaga otomatis di JAMIN CEK.',
            date: now,
            severity: 'success',
            read: false,
            targetRoute: 'jamin-jaga',
            patientId,
          };
          return {
            ...prev,
            patients: updatedPatients,
            notifications: [notif, ...prev.notifications],
          };
        }

        if (result === 'belum') {
          const updatedPatients = prev.patients.map((p) =>
            p.id === patientId
              ? { ...p, status: 'belum_cek' as const, lastCheckedDate: now }
              : p
          );
          const notif: AppNotification = {
            id: `notif-${Date.now()}`,
            title: `${patient.nickname} belum bisa cek mandiri`,
            message: `Pendamping ${patient.companion} dijadwalkan menelepon untuk memandu langkah pengecekan.`,
            date: now,
            severity: 'warning',
            read: false,
            targetRoute: 'ruang-pendamping',
            patientId,
          };
          return {
            ...prev,
            patients: updatedPatients,
            notifications: [notif, ...prev.notifications],
          };
        }

        // result === 'nonaktif' -> ensure ticket exists & routes computed via strict case rules!
        const updatedPatient: PatientRecord = {
          ...patient,
          status: 'nonaktif',
          inactiveSince: patient.inactiveSince ?? now,
          lastCheckedDate: now,
        };
        const existingOpen = prev.tickets.find(
          (t) =>
            t.patientId === patientId &&
            (t.status === 'terbuka' || t.status === 'diproses')
        );

        const evaluation = evaluateRoutes(updatedPatient, now, existingOpen);
        const deadline =
          evaluation.isUrgentVisit
            ? addDaysIso(now, 2)
            : addDaysIso(now, 7);

        if (existingOpen) {
          const updatedTicket: TicketRecord = {
            ...existingOpen,
            activeRoutes: evaluation.defaultActiveRoutes,
            escalated: existingOpen.escalated || evaluation.isUrgentVisit,
            activities: [
              ...existingOpen.activities,
              {
                id: `act-${Date.now()}`,
                date: now,
                actor: updatedPatient.nickname,
                description: `Laporan ulang status nonaktif diterima. Jalur aktif: ${evaluation.defaultActiveRoutes.join(', ')}.`,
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
              p.id === patientId ? updatedPatient : p
            ),
            tickets: prev.tickets.map((t) =>
              t.id === updatedTicket.id ? updatedTicket : t
            ),
            notifications: [
              {
                id: `notif-${Date.now()}`,
                title: `Tiket ${updatedTicket.id} diperbarui (${updatedPatient.nickname})`,
                message: `Status nonaktif dilaporkan. Jalur aktif: ${evaluation.defaultActiveRoutes.join(', ')}.`,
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
        }, 20);
        const newId = `J-${String(maxNum + 1).padStart(3, '0')}`;
        const bottleneckStage =
          evaluation.defaultActiveRoutes.includes('C') ? 'jaminan' : 'kelurahan';

        const newTicket: TicketRecord = {
          id: newId,
          patientId,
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
              actor: updatedPatient.nickname,
              description: `Tiket ${newId} dibuat otomatis dari laporan status nonaktif di JAMIN CEK. Jalur aktif: ${evaluation.defaultActiveRoutes.join(', ')}.`,
              status: 'warning',
            },
          ],
          notes: [],
          escalated: evaluation.isUrgentVisit,
          coordinatorRequested: evaluation.defaultActiveRoutes.includes('C'),
          callRequested: false,
        };
        createdOrUpdated = newTicket;

        return {
          ...prev,
          activePatientId: patientId,
          activeTicketId: newId,
          patients: prev.patients.map((p) =>
            p.id === patientId
              ? { ...updatedPatient, status: 'nonaktif', bottleneckStage }
              : p
          ),
          tickets: [newTicket, ...prev.tickets],
          notifications: [
            {
              id: `notif-${Date.now()}`,
              title: `Tiket baru ${newId} dibuat (${updatedPatient.nickname})`,
              message: `Masuk ke Ruang Pendamping (${updatedPatient.companion}). Jalur aktif: ${evaluation.defaultActiveRoutes.join(', ')}.`,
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
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              checklist: t.checklist.map((item) =>
                item.id === itemId ? { ...item, checked: !item.checked } : item
              ),
            }
          : t
      ),
    }));
  }, []);

  const addTicketNote = useCallback((ticketId: string, note: string) => {
    const trimmed = note.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              notes: [...t.notes, `${formatDateId(prev.currentDate)}: ${trimmed}`],
              activities: [
                ...t.activities,
                {
                  id: `act-${Date.now()}`,
                  date: prev.currentDate,
                  actor:
                    prev.role === 'koordinator'
                      ? 'Koordinator'
                      : prev.role === 'pendamping'
                        ? t.companion
                        : t.patientNickname,
                  description: `Catatan ditambahkan: ${trimmed}`,
                  status: 'pending',
                },
              ],
            }
          : t
      ),
    }));
  }, []);

  const requestCallPendamping = useCallback((ticketId: string) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              callRequested: true,
              activities: [
                ...t.activities,
                {
                  id: `act-${Date.now()}`,
                  date: prev.currentDate,
                  actor: t.patientNickname,
                  description: `Permintaan panggilan ke pendamping ${t.companion} dicatat.`,
                  status: 'pending',
                },
              ],
            }
          : t
      ),
    }));
  }, []);

  const requestCoordinatorHelp = useCallback((ticketId: string) => {
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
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
                    actor: t.companion,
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
                message: `${target.companion} membutuhkan dukungan untuk ${target.patientNickname}.`,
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
                    actor: prev.role === 'koordinator' ? 'Koordinator' : t.companion,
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
                message: `${target.patientNickname} ditandai prioritas mendesak. Tetap berangkat berobat sesuai jadwal.`,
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
      tickets: prev.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              activeRoutes: routes,
              activities: [
                ...t.activities,
                {
                  id: `act-${Date.now()}`,
                  date: prev.currentDate,
                  actor: prev.role === 'koordinator' ? 'Koordinator' : t.companion,
                  description: `Jalur pendampingan diperbarui menjadi: ${routes.join(', ')}.`,
                  status: 'pending',
                },
              ],
            }
          : t
      ),
    }));
  }, []);

  const recordDecision = useCallback(
    (ticketId: string, outcome: 'disetujui' | 'ditolak', note: string) => {
      setState((prev) => {
        const ticket = prev.tickets.find((t) => t.id === ticketId);
        if (!ticket) return prev;
        const patient = prev.patients.find((p) => p.id === ticket.patientId);
        const now = prev.currentDate;

        const cleanNote =
          note.trim() ||
          (outcome === 'disetujui'
            ? 'Pengajuan disetujui pada simulasi. Dilanjutkan ke JAMIN JAGA hingga data selesai diperbaiki.'
            : 'Jalur A ditolak pada simulasi. Jalur C (Jaminan lain) dibuka otomatis.');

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
                    decision: {
                      outcome: 'disetujui',
                      decidedAt: now,
                      decidedBy: 'Simulasi keputusan',
                      note: cleanNote,
                    },
                    activities: [
                      ...t.activities,
                      {
                        id: `act-${Date.now()}`,
                        date: now,
                        actor: 'Simulasi keputusan',
                        description: `Disetujui: ${cleanNote}`,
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
                    everReactivated: ticket.activeRoutes.includes('A') ? true : p.everReactivated,
                    inactiveSince: undefined,
                    bottleneckStage: 'perbaikan',
                  }
                : p
            ),
            notifications: [
              {
                id: `notif-${Date.now()}`,
                title: `Simulasi keputusan: ${ticket.id} Disetujui`,
                message: `${patient?.nickname ?? 'Pasien'} kini berstatus Pulih. Lanjutkan pemantauan di JAMIN JAGA.`,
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

        // Rejected: unlock Jalur C automatically & mark routeARejected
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
                  activeRoutes: nextRoutes,
                  decision: {
                    outcome: 'ditolak',
                    decidedAt: now,
                    decidedBy: 'Simulasi keputusan',
                    note: cleanNote,
                  },
                  activities: [
                    ...t.activities,
                    {
                      id: `act-${Date.now()}`,
                      date: now,
                      actor: 'Simulasi keputusan',
                      description: `Ditolak: ${cleanNote}. Jalur C (Jaminan lain) aktif otomatis.`,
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
              message: `Jalur A ditolak untuk ${patient?.nickname ?? 'Pasien'}. Jalur C (Jaminan lain) kini aktif.`,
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
    setState((prev) => {
      const updatedPatients = prev.patients.map((p) => {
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
        };
      });
      return {
        ...prev,
        patients: updatedPatients,
      };
    });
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
              ? patient?.companion ?? 'Dita'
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
              title: `Pesan baru dari ${senderName}`,
              message: trimmed.slice(0, 80),
              date: prev.currentDate,
              severity: 'info',
              read: false,
              targetRoute: prev.role === 'pasien' ? 'ruang-pendamping' : 'jamin-urus',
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
    setState(DEFAULT_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value: JaminContextValue = {
    ...state,
    activePatient,
    activeTicket,
    unreadNotificationsCount,
    timePlaying,
    setTimePlaying,
    setRole,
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
