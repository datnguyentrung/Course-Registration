const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface CalendarDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export function parseIsoDateParts(dateStr: string): CalendarDateParts | null {
  const match = ISO_DATE_RE.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() + 1 !== month ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function isValidIsoDate(dateStr: string): boolean {
  return parseIsoDateParts(dateStr) !== null;
}

export function formatCalendarDate(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toUtcTimestamp(dateStr: string): number {
  const parts = parseIsoDateParts(dateStr);
  if (!parts) {
    throw new Error(`Ngày ISO không hợp lệ: "${dateStr}"`);
  }
  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

export function addDays(dateStr: string, days: number): string {
  const ts = toUtcTimestamp(dateStr);
  const next = new Date(ts + days * 86_400_000);
  return formatCalendarDate(
    next.getUTCFullYear(),
    next.getUTCMonth() + 1,
    next.getUTCDate(),
  );
}

/**
 * Returns ISO weekday: Monday = 1 ... Sunday = 7.
 * Uses UTC day-of-week so local browser timezone never shifts calendar date.
 */
export function getIsoWeekday(dateStr: string): number {
  const ts = toUtcTimestamp(dateStr);
  const utcDay = new Date(ts).getUTCDay(); // 0=Sun..6=Sat
  return utcDay === 0 ? 7 : utcDay;
}

export function compareIsoDates(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function getWeekStartMonday(dateStr: string): string {
  const weekday = getIsoWeekday(dateStr);
  return addDays(dateStr, -(weekday - 1));
}

export function formatDisplayDate(dateStr: string): string {
  const parts = parseIsoDateParts(dateStr);
  if (!parts) return dateStr;
  return `${String(parts.day).padStart(2, '0')}/${String(parts.month).padStart(2, '0')}/${parts.year}`;
}

export function formatShortDayMonth(dateStr: string): string {
  const parts = parseIsoDateParts(dateStr);
  if (!parts) return dateStr;
  return `${String(parts.day).padStart(2, '0')}/${String(parts.month).padStart(2, '0')}`;
}

export interface SemesterWeek {
  weekIndex: number; // 1-based
  startDate: string; // Monday
  endDate: string; // Sunday
  days: string[]; // 7 ISO dates Mon..Sun
}

export function getSemesterWeeks(startDate: string, endDate: string): SemesterWeek[] {
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate) || startDate > endDate) {
    return [];
  }
  const weeks: SemesterWeek[] = [];
  let cursor = getWeekStartMonday(startDate);
  let weekIndex = 1;
  while (cursor <= endDate) {
    const days: string[] = [];
    for (let i = 0; i < 7; i++) {
      days.push(addDays(cursor, i));
    }
    weeks.push({
      weekIndex,
      startDate: days[0],
      endDate: days[6],
      days,
    });
    cursor = addDays(cursor, 7);
    weekIndex++;
  }
  return weeks;
}
