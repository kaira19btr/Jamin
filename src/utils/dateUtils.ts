export const TIME_START = '2027-03-01';
export const TIME_END = '2027-09-30';

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function toIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toIsoDate(d);
}

export function diffDays(fromIso: string, toIso: string): number {
  const ms = parseIsoDate(toIso).getTime() - parseIsoDate(fromIso).getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export function formatDateId(iso: string): string {
  if (!iso) return '-';
  const d = parseIsoDate(iso);
  return `${d.getUTCDate()} ${MONTHS_ID[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatDateShortId(iso: string): string {
  if (!iso) return '-';
  const d = parseIsoDate(iso);
  return `${d.getUTCDate()} ${MONTHS_SHORT_ID[d.getUTCMonth()]}`;
}

export function formatDayMonthId(iso: string): string {
  if (!iso) return '-';
  const d = parseIsoDate(iso);
  return `${d.getUTCDate()} ${MONTHS_ID[d.getUTCMonth()]}`;
}

export function totalTimeSpanDays(): number {
  return diffDays(TIME_START, TIME_END);
}

export function offsetToIso(offsetDays: number): string {
  const clamped = Math.max(0, Math.min(totalTimeSpanDays(), Math.round(offsetDays)));
  return addDaysIso(TIME_START, clamped);
}

export function isoToOffset(iso: string): number {
  return Math.max(0, Math.min(totalTimeSpanDays(), diffDays(TIME_START, iso)));
}

export function inactiveMonthsFrom(inactiveSince: string | undefined, currentDate: string): number {
  if (!inactiveSince) return 0;
  const days = diffDays(inactiveSince, currentDate);
  if (days <= 0) return 0;
  return Number((days / 30.4375).toFixed(1));
}
