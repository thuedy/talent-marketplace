import { absences, assignments } from '../data/mock';
import type { Absence, Assignment } from '../data/types';
import { HORIZON_DAYS, dateAtOffset, dayOffset, formatShort } from './dates';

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

  const booked = new Array<number>(HORIZON_DAYS).fill(0);
  const tentative = new Array<number>(HORIZON_DAYS).fill(0);
  const absence = new Array<Absence | null>(HORIZON_DAYS).fill(null);

  for (const asg of assignmentsFor(consultantId)) {
    const r = clampToHorizon(asg.start, asg.end);
    if (!r) continue;
    for (let d = r.from; d <= r.to; d++) {
      booked[d] += asg.allocation;
      if (asg.status === 'tentative') tentative[d] += asg.allocation;
    }
  }
  for (const ab of absencesFor(consultantId)) {
    const r = clampToHorizon(ab.start, ab.end);
    if (!r) continue;
    for (let d = r.from; d <= r.to; d++) absence[d] = ab;
  }

  const load = { booked, tentative, absence };
  cache.set(consultantId, load);
  return load;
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
  const load = dailyLoad(consultantId);
  const peak = Math.max(...load.booked);
  const freeNow = freeOn(load, 0);

  if (load.booked[0] > 100) {
    const next = firstFreeSlot(load, 0);
    return {
      tone: 'over',
      label: `Overbooked: ${load.booked[0]}% now`,
      tentative: tentativeNote(load, 0),
      detail: next
        ? `${next.pct >= 100 ? 'Free' : `${next.pct}% free`} from ${formatShort(dateAtOffset(next.day))}`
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
    label: pct >= 100 ? `Free ${when}` : `${pct}% free ${when}`,
    tentative: tentativeNote(load, day),
    detail: firstOver >= 0 ? `Overbooked from ${formatShort(dateAtOffset(firstOver))}` : undefined,
    freeNow,
    peak,
  };
}

/** True if the person is at least `minFreePct` free on every day of the 4 weeks starting at `fromDay`. */
export function matchesAvailability(consultantId: string, minFreePct: number, fromDay: number): boolean {
  if (minFreePct <= 0) return true;
  const load = dailyLoad(consultantId);
  const start = Math.min(Math.max(0, fromDay), HORIZON_DAYS - 1);
  return minFree(load, start, 28) >= minFreePct;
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
