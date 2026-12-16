const DAY_MS = 86_400_000;

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** The prototype's "today": the start of the timeline. */
export const TODAY = startOfDay(new Date());

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function addMonths(d: Date, n: number): Date {
  const r = new Date(d);
  r.setMonth(r.getMonth() + n);
  return r;
}

export function toISO(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function parseISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Whole days from a to b (DST-safe). */
export function diffDays(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY_MS);
}

/** ISO date n days from today. Used to keep mock data relative to today. */
export function fromToday(n: number): string {
  return toISO(addDays(TODAY, n));
}

/** End of the 6-month availability window (exclusive). */
export const HORIZON_END = addMonths(TODAY, 6);
export const HORIZON_DAYS = diffDays(TODAY, HORIZON_END);

export function dayOffset(iso: string): number {
  return diffDays(TODAY, parseISO(iso));
}

export function dateAtOffset(n: number): Date {
  return addDays(TODAY, n);
}

/** "15 Jan" */
export function formatShort(d: Date | string): string {
  const date = typeof d === 'string' ? parseISO(d) : d;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** "15 Jan 2027" */
export function formatLong(d: Date | string): string {
  const date = typeof d === 'string' ? parseISO(d) : d;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "Thu 15 Jan" */
export function formatWithWeekday(d: Date): string {
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "Mar 2025" */
export function formatMonthYear(d: Date | string): string {
  const date = typeof d === 'string' ? parseISO(d) : d;
  return date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

export function formatRange(start: string, end: string): string {
  return `${formatShort(start)} – ${formatShort(end)}`;
}

export function formatLongRange(start: string, end: string): string {
  return `${formatLong(start)} – ${formatLong(end)}`;
}

/** "today", "yesterday", "5 days ago", "3 weeks ago", "4 months ago", "over a year ago" */
export function formatRelative(iso: string): string {
  const days = diffDays(parseISO(iso), TODAY);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) {
    const w = Math.floor(days / 7);
    return w === 1 ? '1 week ago' : `${w} weeks ago`;
  }
  if (days < 365) {
    const m = Math.max(1, Math.floor(days / 30.44));
    return m === 1 ? '1 month ago' : `${m} months ago`;
  }
  return 'over a year ago';
}

/** True if the date is more than 6 months before today. */
export function isOlderThanSixMonths(iso: string): boolean {
  return parseISO(iso) < addMonths(TODAY, -6);
}
