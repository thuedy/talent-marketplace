import { projectById } from '../talent/mock';
import { absencesFor, assignmentsFor, dailyLoad, freeOn, type DailyLoad } from '../availability/availability';
import { HORIZON_DAYS, dateAtOffset, dayOffset, formatRange, formatWithWeekday, toISO } from '../../shared/lib/dates';

/** A stretch of days with the same booking, tentative share and absence. */
export interface Run {
  from: number;
  to: number; // inclusive
  booked: number;
  tentative: number;
  absent: boolean;
}

export function runsFor(load: DailyLoad): Run[] {
  const runs: Run[] = [];
  for (let d = 0; d < HORIZON_DAYS; d++) {
    const booked = load.booked[d];
    const tentative = load.tentative[d];
    const absent = !!load.absence[d];
    const last = runs[runs.length - 1];
    const sameAbsence = absent && last?.absent && load.absence[d] === load.absence[last.to];
    if (last && last.to === d - 1 && (sameAbsence || (!absent && !last.absent && last.booked === booked && last.tentative === tentative))) {
      last.to = d;
    } else {
      runs.push({ from: d, to: d, booked, tentative, absent });
    }
  }
  return runs;
}

/** Tooltip lines for one day: date, absence or the projects booked that day, then what's free. */
export function dayDetails(consultantId: string, load: DailyLoad, day: number): string[] {
  const lines = [formatWithWeekday(dateAtOffset(day))];
  const ab = load.absence[day];
  if (ab) {
    lines.push(`${ab.type} · ${formatRange(ab.start, ab.end)}`);
    return lines;
  }
  const iso = toISO(dateAtOffset(day));
  for (const asg of assignmentsFor(consultantId)) {
    if (asg.start > iso || asg.end < iso) continue;
    const p = projectById(asg.projectId);
    const status = asg.status === 'tentative' ? ', tentative' : '';
    lines.push(`${p ? `${p.client}: ${p.name}` : asg.projectId} · ${asg.allocation}%${status} · ${formatRange(asg.start, asg.end)}`);
  }
  const booked = load.booked[day];
  if (booked > 100) lines.push(`Overbooked: ${booked}% (${booked - 100}% over capacity)`);
  else lines.push(booked === 0 ? 'Fully free' : `${freeOn(load, day)}% free`);
  return lines;
}

/** Today's availability in words, for the screen-reader label of a row. */
export function rowSummary(consultantId: string): string {
  const load = dailyLoad(consultantId);
  const free = freeOn(load, 0);
  const absNow = absencesFor(consultantId).find((a) => dayOffset(a.start) <= 0 && dayOffset(a.end) >= 0);
  if (absNow) return `${absNow.type} today`;
  if (load.booked[0] > 100) return `Overbooked today (${load.booked[0]}%)`;
  return `${free}% free today`;
}
