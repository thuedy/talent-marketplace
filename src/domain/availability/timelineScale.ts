import { HORIZON_DAYS, HORIZON_END, TODAY, addMonths, diffDays } from '../../shared/lib/dates';

export interface MonthTick {
  day: number;
  label: string;
}

/** Left position or width of a day offset inside the 6-month track, as a CSS percentage. */
export function pct(day: number): string {
  return `${(day / HORIZON_DAYS) * 100}%`;
}

/** First day of each month inside the horizon, e.g. { day: 21, label: 'Jan 2027' }. */
export function monthTicks(): MonthTick[] {
  const ticks: MonthTick[] = [];
  let m = new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 1);
  while (m < HORIZON_END) {
    const label = m.getMonth() === 0 ? `Jan ${m.getFullYear()}` : m.toLocaleDateString('en-GB', { month: 'short' });
    ticks.push({ day: diffDays(TODAY, m), label });
    m = addMonths(m, 1);
  }
  return ticks;
}
