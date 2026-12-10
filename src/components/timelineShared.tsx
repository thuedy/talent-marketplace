import { useLayoutEffect, useRef, useState } from 'react';
import { HORIZON_DAYS, HORIZON_END, TODAY, addMonths, diffDays } from '../lib/dates';

/** Shared pieces of the profile timeline and the people timeline, so both look the same. */

/** Left position / width of a day offset inside the 6-month track, as a CSS percentage. */
export const pct = (day: number) => `${(day / HORIZON_DAYS) * 100}%`;

/** First day of each month inside the horizon, e.g. { day: 21, label: 'Jan 2027' }. */
export function monthTicks() {
  const ticks: { day: number; label: string }[] = [];
  let m = new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 1);
  while (m < HORIZON_END) {
    const label = m.getMonth() === 0 ? `Jan ${m.getFullYear()}` : m.toLocaleDateString('en-GB', { month: 'short' });
    ticks.push({ day: diffDays(TODAY, m), label });
    m = addMonths(m, 1);
  }
  return ticks;
}

/** Track an element's size so an SVG can draw in real pixels (keeps hatching undistorted). */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** SVG hatch patterns for tentative bookings and absences: `${prefix}tentative-hatch`, `${prefix}absence-hatch`. */
export function HatchPatterns({ prefix = '' }: { prefix?: string }) {
  return (
    <defs>
      <pattern id={`${prefix}tentative-hatch`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <rect width="7" height="7" fill="var(--accent-soft)" />
        <line x1="0" y1="0" x2="0" y2="7" stroke="var(--accent-tint)" strokeWidth="5" />
      </pattern>
      <pattern id={`${prefix}absence-hatch`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <rect width="7" height="7" fill="var(--absence-bg)" />
        <line x1="0" y1="0" x2="0" y2="7" stroke="var(--absence-line)" strokeWidth="3" />
      </pattern>
    </defs>
  );
}
