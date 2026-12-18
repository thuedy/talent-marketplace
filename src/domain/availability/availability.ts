import { absences, assignments } from '../talent/mock';
import type { Absence, Assignment } from '../talent/types';
import { HORIZON_DAYS, dateAtOffset, dayOffset, formatShort } from '../../shared/lib/dates';

/**
 * Availability rules for the prototype:
 * - Tentative assignments count as booked.
 * - An absence makes the day fully unavailable, but short absences don't break up a free period.
 * - All numbers are percent of full time, per calendar day, over the next 6 months.
 */

export interface DailyLoad {
  booked: number[]; // confirmed + tentative allocation per day
  tentative: number[]; // tentative part of booked
  absence: (Absence | null)[]; // absence covering the day, if any
}

const cache = new Map<string, DailyLoad>();

export function assignmentsFor(consultantId: string): Assignment[] {
  return assignments.filter((x) => x.consultantId === consultantId);
}

export function absencesFor(consultantId: string): Absence[] {
  return absences.filter((x) => x.consultantId === consultantId);
}

/** Clamp an inclusive ISO date range to day offsets inside the horizon. Null if fully outside. */
export function clampToHorizon(start: string, end: string): { from: number; to: number } | null {
  const from = Math.max(0, dayOffset(start));
  const to = Math.min(HORIZON_DAYS - 1, dayOffset(end));
  return from > to ? null : { from, to };
}

export function dailyLoad(consultantId: string): DailyLoad {
  const hit = cache.get(consultantId);
  if (hit) return hit;
  const load = buildDailyLoad(assignmentsFor(consultantId), absencesFor(consultantId));
  cache.set(consultantId, load);
  return load;
}

/** Day-by-day booking and absence over the horizon, from one person's assignments and absences. */
export function buildDailyLoad(assignments: Assignment[], absences: Absence[]): DailyLoad {
  const booked = new Array<number>(HORIZON_DAYS).fill(0);
  const tentative = new Array<number>(HORIZON_DAYS).fill(0);
  const absence = new Array<Absence | null>(HORIZON_DAYS).fill(null);

  for (const asg of assignments) {
    const r = clampToHorizon(asg.start, asg.end);
    if (!r) continue;
    for (let d = r.from; d <= r.to; d++) {
      booked[d] += asg.allocation;
      if (asg.status === 'tentative') tentative[d] += asg.allocation;
    }
  }
  for (const ab of absences) {
    const r = clampToHorizon(ab.start, ab.end);
    if (!r) continue;
    for (let d = r.from; d <= r.to; d++) absence[d] = ab;
  }
  return { booked, tentative, absence };
}

export function freeOn(load: DailyLoad, day: number): number {
  if (load.absence[day]) return 0;
  return Math.max(0, 100 - load.booked[day]);
}

/**
 * Lowest free % over a window of days. Short absences (e.g. a week of holiday) are skipped,
 * so they don't hide someone who is otherwise free; if most of the window is absence, it counts as 0.
 */
function minFree(load: DailyLoad, from: number, days: number): number {
  let min = 100;
  let absent = 0;
  const to = Math.min(HORIZON_DAYS - 1, from + days - 1);
  for (let d = from; d <= to; d++) {
    if (load.absence[d]) {
      absent++;
      continue;
    }
    min = Math.min(min, freeOn(load, d));
  }
  return absent * 2 > to - from + 1 ? 0 : min;
}

export type AvailabilityTone = 'good' | 'partial' | 'later' | 'busy' | 'over';

export interface AvailabilitySummary {
  tone: AvailabilityTone;
  label: string; // e.g. "60% free from 15 Jan"
  tentative?: string; // e.g. "50% tentative from 29 Dec"
  detail?: string; // e.g. "Overbooked from 3 Feb"
  freeNow: number;
  peak: number;
}

/** Days a free slot must last before we call someone "free from" a date. */
const MIN_SLOT_DAYS = 14;

export interface FreeSlot {
  day: number; // first day of the slot, as offset from today
  pct: number; // free % across the slot
}

/**
 * First day on or after `fromDay` where the person is free for at least 2 weeks.
 * Only counts slots that fit fully inside the 6-month window. Null = fully booked.
 */
function firstFreeSlot(load: DailyLoad, fromDay: number): FreeSlot | null {
  for (let d = Math.max(0, fromDay); d <= HORIZON_DAYS - MIN_SLOT_DAYS; d++) {
    if (freeOn(load, d) <= 0) continue; // the slot must start on a free working day
    const pct = minFree(load, d, MIN_SLOT_DAYS);
    if (pct > 0) return { day: d, pct };
  }
  return null;
}

/** Tentative booking at or after `day`: "50% tentative", or "50% tentative from 29 Dec" if it starts later. */
function tentativeNote(load: DailyLoad, day: number): string | undefined {
  if (load.tentative[day] > 0) return `${load.tentative[day]}% tentative`;
  for (let t = day + 1; t < HORIZON_DAYS; t++) {
    if (load.tentative[t] > 0) return `${load.tentative[t]}% tentative from ${formatShort(dateAtOffset(t))}`;
  }
  return undefined;
}

export function availabilitySummary(consultantId: string): AvailabilitySummary {
  return summarizeLoad(dailyLoad(consultantId));
}

export function summarizeLoad(load: DailyLoad): AvailabilitySummary {
  const peak = Math.max(...load.booked);
  const freeNow = freeOn(load, 0);

  if (load.booked[0] > 100) {
    const next = firstFreeSlot(load, 0);
    return {
      tone: 'over',
      label: `Overbooked: ${load.booked[0]}% now`,
      tentative: tentativeNote(load, 0),
      detail: next
        ? `${next.pct}% free from ${formatShort(dateAtOffset(next.day))}`
        : 'Booked for more than full time',
      freeNow: 0,
      peak,
    };
  }

  const slot = firstFreeSlot(load, 0);
  if (!slot) {
    return { tone: 'busy', label: 'Fully booked for 6 months', tentative: tentativeNote(load, 0), freeNow, peak };
  }

  const { day, pct } = slot;
  const when = day === 0 ? 'now' : `from ${formatShort(dateAtOffset(day))}`;
  const firstOver = load.booked.findIndex((b) => b > 100);
  return {
    tone: day === 0 ? (pct >= 50 ? 'good' : 'partial') : 'later',
    label: `${pct}% free ${when}`,
    tentative: tentativeNote(load, day),
    detail: firstOver >= 0 ? `Overbooked from ${formatShort(dateAtOffset(firstOver))}` : undefined,
    freeNow,
    peak,
  };
}

export const AVAILABILITY_WINDOW_DAYS = 28;

/** Lowest free % over the 4 weeks starting at `fromDay`. */
export function freeShare(consultantId: string, fromDay: number): number {
  const start = Math.min(Math.max(0, fromDay), HORIZON_DAYS - 1);
  return minFree(dailyLoad(consultantId), start, AVAILABILITY_WINDOW_DAYS);
}

/** The same, as if every tentative booking fell through. */
export function freeShareIfConfirmedOnly(consultantId: string, fromDay: number): number {
  const load = dailyLoad(consultantId);
  const confirmed = { ...load, booked: load.booked.map((b, day) => b - load.tentative[day]) };
  const start = Math.min(Math.max(0, fromDay), HORIZON_DAYS - 1);
  return minFree(confirmed, start, AVAILABILITY_WINDOW_DAYS);
}

/** True if the person is at least `minFreePct` free on every day of the 4 weeks starting at `fromDay`. */
export function matchesAvailability(consultantId: string, minFreePct: number, fromDay: number): boolean {
  return minFreePct <= 0 || freeShare(consultantId, fromDay) >= minFreePct;
}

/** First stretch of at least 2 weeks with free time, on or after `fromDay`. Null = fully booked. */
export function nextFreeSlot(consultantId: string, fromDay: number): FreeSlot | null {
  return firstFreeSlot(dailyLoad(consultantId), fromDay);
}

/**
 * Compare two people for "most available first", looking from `fromDay`:
 * free sooner first, then more free %, then fully booked last.
 */
export function compareAvailability(aId: string, bId: string, fromDay: number): number {
  const a = firstFreeSlot(dailyLoad(aId), fromDay);
  const b = firstFreeSlot(dailyLoad(bId), fromDay);
  if (!a || !b) return (a ? 0 : 1) - (b ? 0 : 1);
  return a.day - b.day || b.pct - a.pct;
}

/* ---------- Profile header: two short lines ---------- */

export interface AvailabilityHeadline {
  tone: AvailabilityTone;
  main: string; // e.g. "100% free until 30 Dec"
  secondary?: string; // e.g. "50% tentatively booked 31 Dec – 30 Mar"
}

type DayState =
  | { kind: 'free'; pct: number; booked: number; tentative: number } // pct 0 = fully booked
  | { kind: 'over'; booked: number; tentative: number }
  | { kind: 'absent'; type: string };

interface StateRun {
  state: DayState;
  from: number;
  to: number; // inclusive
}

/** Absences shorter than this don't end a period (same idea as the filters). */
const SHORT_ABSENCE_DAYS = 14;

function sameState(a: DayState, b: DayState): boolean {
  if (a.kind !== b.kind) return false;
  // Tentative counts as booked, so the period only changes when the free % does.
  if (a.kind === 'free' && b.kind === 'free') return a.pct === b.pct;
  if (a.kind === 'absent' && b.kind === 'absent') return a.type === b.type;
  return true; // overbooked stays one period even if the % changes
}

/** Stretches of days with the same availability; short absences take on the state around them. */
function stateRuns(load: DailyLoad): StateRun[] {
  const raw: StateRun[] = [];
  for (let d = 0; d < HORIZON_DAYS; d++) {
    const ab = load.absence[d];
    const booked = load.booked[d];
    const tentative = load.tentative[d];
    const state: DayState = ab
      ? { kind: 'absent', type: ab.type }
      : booked > 100
        ? { kind: 'over', booked, tentative }
        : { kind: 'free', pct: 100 - booked, booked, tentative };
    const last = raw[raw.length - 1];
    if (last && sameState(last.state, state)) last.to = d;
    else raw.push({ state, from: d, to: d });
  }
  // Fold short absences into the period before them (or after, at the very start).
  const runs: StateRun[] = [];
  raw.forEach((r, i) => {
    const short = r.state.kind === 'absent' && r.to - r.from + 1 < SHORT_ABSENCE_DAYS;
    const prev = runs[runs.length - 1];
    if (short && prev) prev.to = r.to;
    else if (short && raw[i + 1]) raw[i + 1].from = r.from;
    else if (prev && sameState(prev.state, r.state)) prev.to = r.to;
    else runs.push({ ...r });
  });
  return runs;
}

const dateOf = (day: number) => formatShort(dateAtOffset(day));
const isLast = (r: StateRun) => r.to >= HORIZON_DAYS - 1;

/** "50% tentatively booked 31 Dec – 30 Mar", "100% booked from 3 Feb (40% tentative)" */
function bookingText(r: StateRun & { state: { booked: number; tentative: number } }): string {
  const { booked, tentative } = r.state;
  const when = isLast(r) ? `from ${dateOf(r.from)}` : `${dateOf(r.from)} – ${dateOf(r.to)}`;
  if (tentative === booked) return `${booked}% tentatively booked ${when}`;
  return `${booked}% booked ${when}${tentative ? ` (${tentative}% tentative)` : ''}`;
}

/** "100% tentative from 19 Feb" if part of a booked period is only tentative. */
function tentativeIn(r: StateRun, load: DailyLoad): string | undefined {
  for (let d = r.from; d <= r.to; d++) {
    const t = load.tentative[d];
    if (t > 0) return d === 0 ? `${t}% of it tentative` : `${t}% tentative from ${dateOf(d)}`;
  }
  return undefined;
}

/** What changes after the first period, in a few words. */
function nextText(current: StateRun, runs: StateRun[], load: DailyLoad): string | undefined {
  const next = runs[runs.indexOf(current) + 1];
  if (!next) return undefined;
  const c = current.state;
  const n = next.state;

  if (c.kind !== 'free' || c.pct === 0) {
    // Busy, overbooked or away now: a long absence next, or when there's free time again.
    if (n.kind === 'absent') return `${n.type} from ${dateOf(next.from)}`;
    const free = runs.find((r) => r.from > current.to && r.state.kind === 'free' && r.state.pct > 0);
    const freeText = free && free.state.kind === 'free' ? `${free.state.pct}% free from ${dateOf(free.from)}` : undefined;
    const tentative = c.kind === 'absent' ? undefined : tentativeIn(current, load);
    return [tentative, freeText].filter(Boolean).join(' · ') || undefined;
  }
  if (n.kind === 'absent') return `${n.type} from ${dateOf(next.from)}`;
  if (n.kind === 'over') return `Overbooked from ${dateOf(next.from)}`;
  if (n.pct > c.pct) return `${n.pct}% free from ${dateOf(next.from)}`;
  if (n.pct === 0 && n.tentative === 0) return `Fully booked from ${dateOf(next.from)}`;
  return bookingText(next as StateRun & { state: { booked: number; tentative: number } });
}

/**
 * Two short lines for the profile header, e.g.
 * "100% free until 30 Dec" + "50% tentatively booked 31 Dec – 30 Mar",
 * "Fully booked until 14 Mar" + "60% free from 15 Mar".
 */
export function availabilityHeadline(consultantId: string): AvailabilityHeadline {
  return headlineForLoad(dailyLoad(consultantId));
}

export function headlineForLoad(load: DailyLoad): AvailabilityHeadline {
  const runs = stateRuns(load);
  const first = runs[0];
  const s = first.state;
  const until = isLast(first) ? null : dateOf(first.to);
  const secondary = nextText(first, runs, load);

  if (s.kind === 'absent') {
    return { tone: 'busy', main: until ? `${s.type} until ${until}` : `${s.type} for 6 months`, secondary };
  }
  if (s.kind === 'over') {
    const peak = Math.max(...load.booked.slice(first.from, first.to + 1));
    return { tone: 'over', main: `Overbooked (${peak}%)${until ? ` until ${until}` : ''}`, secondary };
  }
  if (s.pct === 0) {
    return { tone: 'busy', main: until ? `Fully booked until ${until}` : 'Fully booked for 6 months', secondary };
  }
  return {
    tone: s.pct >= 50 ? 'good' : 'partial',
    main: until ? `${s.pct}% free until ${until}` : `${s.pct}% free for the next 6 months`,
    secondary,
  };
}
