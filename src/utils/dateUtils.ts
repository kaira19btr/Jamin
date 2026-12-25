export const TIME_START = '2027-03-02';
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

export function addMonthsIso(iso: string, months: number): string {
  const d = parseIsoDate(iso);
  const origDay = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + months);
  // Clamp overflow (e.g. Jan 31 -> Feb 28)
  if (d.getUTCDate() !== origDay) {
    d.setUTCDate(0);
  }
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

/** Indonesian decimal format using comma, e.g. 2.3 -> "2,3" */
export function formatDecimalId(value: number, fractionDigits = 1): string {
  return value.toFixed(fractionDigits).replace('.', ',');
}

/** Format duration in days as full Indonesian text, never "7h" */
export function formatDaysCountdownId(days: number): string {
  if (days < 0) return `lewat ${Math.abs(days)} hari`;
  if (days === 0) return 'hari ini';
  return `${days} hari lagi`;
}

export function formatDaysShortLabelId(days: number): string {
  if (days < 0) return `Lewat ${Math.abs(days)} hari`;
  if (days === 0) return 'Hari ini';
  return `${days} hari`;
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

/** Returns null when inactive date is unknown so callers never assume 0 months */
export function inactiveMonthsOrNull(
  inactiveSince: string | undefined,
  currentDate: string,
  inactiveUnknown?: boolean
): number | null {
  if (inactiveUnknown || !inactiveSince) return null;
  const days = diffDays(inactiveSince, currentDate);
  if (days <= 0) return 0;
  return Number((days / 30.4375).toFixed(1));
}

export function formatInactiveDurationId(
  inactiveSince: string | undefined,
  currentDate: string,
  inactiveUnknown?: boolean
): string {
  if (inactiveUnknown) return 'Tidak diketahui';
  if (!inactiveSince) return 'Tidak berlaku';
  const days = diffDays(inactiveSince, currentDate);
  if (days <= 0) return '0 hari';
  if (days < 30) return `${days} hari`;
  const months = Number((days / 30.4375).toFixed(1));
  return `${formatDecimalId(months)} bulan`;
}

export function inactiveMonthsFrom(
  inactiveSince: string | undefined,
  currentDate: string
): number {
  if (!inactiveSince) return 0;
  const days = diffDays(inactiveSince, currentDate);
  if (days <= 0) return 0;
  return Number((days / 30.4375).toFixed(1));
}
