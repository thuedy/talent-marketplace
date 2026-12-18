import { describe, expect, it } from 'vitest';
import type { Absence, Assignment } from '../../talent/types';
import { HORIZON_DAYS, dateAtOffset, formatShort, fromToday } from '../../../shared/lib/dates';
import { buildDailyLoad, headlineForLoad, summarizeLoad } from '../availability';

const LAST_DAY = HORIZON_DAYS - 1;

function booking(fromDay: number, toDay: number, allocation: number, status: Assignment['status'] = 'confirmed'): Assignment {
  return { id: `a${fromDay}`, consultantId: 'x', projectId: 'p', allocation, start: fromToday(fromDay), end: fromToday(toDay), status };
}

function away(fromDay: number, toDay: number, type: Absence['type'] = 'Holiday'): Absence {
  return { id: `h${fromDay}`, consultantId: 'x', type, start: fromToday(fromDay), end: fromToday(toDay) };
}

const day = (n: number) => formatShort(dateAtOffset(n));
const summary = (assignments: Assignment[], absences: Absence[] = []) => summarizeLoad(buildDailyLoad(assignments, absences));
const headline = (assignments: Assignment[], absences: Absence[] = []) => headlineForLoad(buildDailyLoad(assignments, absences));

describe('buildDailyLoad', () => {
  it('adds up overlapping bookings and keeps the tentative part separately', () => {
    const load = buildDailyLoad([booking(0, 9, 50), booking(5, 9, 30, 'tentative')], []);
    expect(load.booked.slice(4, 6)).toEqual([50, 80]);
    expect(load.tentative.slice(4, 6)).toEqual([0, 30]);
  });

  it('ignores the part of a booking outside the 6-month horizon', () => {
    const load = buildDailyLoad([booking(-30, 2, 100), booking(LAST_DAY + 1, LAST_DAY + 30, 100)], []);
    expect(load.booked.slice(0, 4)).toEqual([100, 100, 100, 0]);
    expect(load.booked).toHaveLength(HORIZON_DAYS);
    expect(Math.max(...load.booked.slice(3))).toBe(0);
  });

  it('marks absence days', () => {
    const holiday = away(3, 4);
    const load = buildDailyLoad([], [holiday]);
    expect(load.absence.slice(2, 6)).toEqual([null, holiday, holiday, null]);
  });
});

describe('summarizeLoad', () => {
  it('calls someone with no bookings fully free now', () => {
    expect(summary([])).toMatchObject({ tone: 'good', label: '100% free now', freeNow: 100, peak: 0 });
  });

  it('calls under half free now partial', () => {
    expect(summary([booking(0, LAST_DAY, 60)])).toMatchObject({ tone: 'partial', label: '40% free now', freeNow: 40 });
  });

  it('says when a fully booked person becomes free', () => {
    expect(summary([booking(0, 29, 100)])).toMatchObject({ tone: 'later', label: `100% free from ${day(30)}`, freeNow: 0 });
  });

  it('counts tentative bookings as booked and says so', () => {
    expect(summary([booking(0, LAST_DAY, 100, 'tentative')])).toMatchObject({
      tone: 'busy',
      label: 'Fully booked for 6 months',
      tentative: '100% tentative',
    });
  });

  it('flags overbooking now and when time frees up', () => {
    expect(summary([booking(0, 9, 100), booking(0, 9, 50)])).toMatchObject({
      tone: 'over',
      label: 'Overbooked: 150% now',
      detail: `100% free from ${day(10)}`,
      freeNow: 0,
      peak: 150,
    });
  });

  it('warns about overbooking later in an otherwise free period', () => {
    expect(summary([booking(40, 49, 120)]).detail).toBe(`Overbooked from ${day(40)}`);
  });

  it('does not let a short holiday hide someone who is otherwise free', () => {
    expect(summary([], [away(2, 6)])).toMatchObject({ tone: 'good', label: '100% free now' });
  });

  it('treats a long absence from today as unavailable', () => {
    expect(summary([], [away(0, 59, 'Parental leave')])).toMatchObject({ tone: 'later', label: `100% free from ${day(60)}` });
  });
});

describe('headlineForLoad', () => {
  it('says free for the whole horizon when nothing is booked', () => {
    expect(headline([])).toEqual({ tone: 'good', main: '100% free for the next 6 months', secondary: undefined });
  });

  it('names the end of the free period and the tentative booking after it', () => {
    expect(headline([booking(30, LAST_DAY, 50, 'tentative')])).toEqual({
      tone: 'good',
      main: `100% free until ${day(29)}`,
      secondary: `50% tentatively booked from ${day(30)}`,
    });
  });

  it('says how long someone is fully booked and when time frees up', () => {
    expect(headline([booking(0, 59, 100)])).toEqual({
      tone: 'busy',
      main: `Fully booked until ${day(59)}`,
      secondary: `100% free from ${day(60)}`,
    });
  });

  it('does not split a free period for a short holiday', () => {
    expect(headline([], [away(10, 14)]).main).toBe('100% free for the next 6 months');
  });

  it('names a long absence that starts today', () => {
    expect(headline([], [away(0, 59, 'Parental leave')]).main).toBe(`Parental leave until ${day(59)}`);
  });
});
