import { describe, expect, it } from 'vitest';
import { HORIZON_DAYS } from '../../../shared/lib/dates';
import type { DailyLoad } from '../../availability/availability';
import type { Absence } from '../../talent/types';
import { runsFor } from '../timelineRuns';

const holiday: Absence = { id: 'h', consultantId: 'x', type: 'Holiday', start: '2027-01-01', end: '2027-01-02' };

function load(days: Partial<Record<number, { booked?: number; tentative?: number; absence?: Absence }>>): DailyLoad {
  const at = (d: number) => days[d] ?? {};
  return {
    booked: Array.from({ length: HORIZON_DAYS }, (_, d) => at(d).booked ?? 0),
    tentative: Array.from({ length: HORIZON_DAYS }, (_, d) => at(d).tentative ?? 0),
    absence: Array.from({ length: HORIZON_DAYS }, (_, d) => at(d).absence ?? null),
  };
}

describe('runsFor', () => {
  it('covers the whole horizon with one run when nothing changes', () => {
    expect(runsFor(load({}))).toEqual([{ from: 0, to: HORIZON_DAYS - 1, booked: 0, tentative: 0, absent: false }]);
  });

  it('starts a new run when the booking or its tentative share changes', () => {
    const runs = runsFor(load({ 1: { booked: 50 }, 2: { booked: 50, tentative: 50 } }));
    expect(runs.slice(0, 4).map((r) => [r.from, r.to, r.booked, r.tentative])).toEqual([
      [0, 0, 0, 0],
      [1, 1, 50, 0],
      [2, 2, 50, 50],
      [3, HORIZON_DAYS - 1, 0, 0],
    ]);
  });

  it('keeps one absence as a single run', () => {
    const runs = runsFor(load({ 3: { absence: holiday }, 4: { absence: holiday } }));
    expect(runs[1]).toMatchObject({ from: 3, to: 4, absent: true });
  });
});
