import { useMemo, useState } from 'react';
import { dailyLoad, freeOn } from './availability';
import { HORIZON_DAYS, dateAtOffset, formatWithWeekday } from '../../shared/lib/dates';
import { HatchPatterns } from './HatchPatterns';
import { pct } from './timelineScale';
import { useElementSize } from '../../shared/hooks/useElementSize';

/** Narrowest gap (in pixels) that gets a "50% free" label in the Free capacity row. */
const MIN_FREE_LABEL_PX = 70;

/** Step path between a lower and an upper value per day (zero height where they're equal). */
function bandPath(lower: number[], upper: number[], x: (d: number) => number, y: (v: number) => number): string {
  let top = '';
  let bottom = '';
  for (let i = 0; i < HORIZON_DAYS; i++) {
    top += `${i === 0 ? 'M' : 'L'}${x(i)} ${y(upper[i])} L${x(i + 1)} ${y(upper[i])} `;
  }
  for (let i = HORIZON_DAYS - 1; i >= 0; i--) {
    bottom += `L${x(i + 1)} ${y(lower[i])} L${x(i)} ${y(lower[i])} `;
  }
  return `${top}${bottom}Z`;
}

interface LoadStripProps {
  consultantId: string;
}

export function LoadStrip({ consultantId }: LoadStripProps) {
  const load = dailyLoad(consultantId);
  const [ref, { width, height }] = useElementSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const peak = Math.max(0, ...load.booked);
  const yMax = Math.max(125, peak + 10);
  const x = (d: number) => (d / HORIZON_DAYS) * width;
  const y = (v: number) => height - (v / yMax) * height;

  // Stacked bands: confirmed (solid), tentative (hatched) up to 100%, then overbooking (red) above 100%.
  const bands = useMemo(() => {
    if (!width || !height) return null;
    const zero = load.booked.map(() => 0);
    const confirmed = load.booked.map((b, i) => Math.min(100, b - load.tentative[i]));
    const capped = load.booked.map((b) => Math.min(100, b));
    const overTop = load.booked.map((b) => Math.max(100, b));
    const hundred = load.booked.map(() => 100);

    const absences: { from: number; to: number }[] = [];
    for (let i = 0; i < HORIZON_DAYS; i++) {
      if (!load.absence[i]) continue;
      const start = i;
      while (i + 1 < HORIZON_DAYS && load.absence[i + 1]) i++;
      absences.push({ from: start, to: i });
    }
    // Stretches of days with the same free capacity (no absence), labelled where wide enough.
    const freeLabels: { key: number; text: string; cx: number; cy: number }[] = [];
    for (let i = 0; i < HORIZON_DAYS; i++) {
      const free = freeOn(load, i);
      if (free <= 0 || load.absence[i]) continue;
      const start = i;
      while (i + 1 < HORIZON_DAYS && !load.absence[i + 1] && freeOn(load, i + 1) === free) i++;
      if (x(i + 1) - x(start) < MIN_FREE_LABEL_PX) continue;
      freeLabels.push({
        key: start,
        text: `${free}% free`,
        cx: (x(start) + x(i + 1)) / 2,
        cy: (y(100) + y(capped[start])) / 2,
      });
    }

    return {
      freeLabels,
      confirmed: bandPath(zero, confirmed, x, y),
      tentative: bandPath(confirmed, capped, x, y),
      over: bandPath(hundred, overTop, x, y),
      absences,
    };
    // x and y only depend on width, height and yMax
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, width, height, yMax]);

  const onMove = (e: React.MouseEvent) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const day = Math.floor(((e.clientX - rect.left) / rect.width) * HORIZON_DAYS);
    setHover(Math.min(HORIZON_DAYS - 1, Math.max(0, day)));
  };

  const hoverInfo = (() => {
    if (hover === null) return null;
    const booked = load.booked[hover];
    const ab = load.absence[hover];
    const parts = [formatWithWeekday(dateAtOffset(hover))];
    if (ab) parts.push(ab.type);
    else {
      parts.push(`${booked}% booked`);
      if (load.tentative[hover]) parts.push(`${load.tentative[hover]}% of it tentative`);
      parts.push(booked > 100 ? `${booked - 100}% over capacity` : `${freeOn(load, hover)}% free`);
    }
    return parts.join(' · ');
  })();

  return (
    <div className="load-strip" ref={ref} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
      {bands && (
        <svg width={width} height={height} aria-hidden="true">
          <HatchPatterns />
          <path d={bands.confirmed} className="load-area" />
          <path d={bands.tentative} className="load-tentative" />
          <path d={bands.over} className="load-over" />
          {bands.absences.map((r) => (
            <rect key={r.from} x={x(r.from)} y={0} width={x(r.to + 1) - x(r.from)} height={height} fill="url(#absence-hatch)" opacity={0.9} />
          ))}
          <line x1={0} x2={width} y1={y(100)} y2={y(100)} className="capacity-line" />
          {bands.freeLabels.map((l) => (
            <text key={l.key} x={l.cx} y={l.cy} className="free-label" textAnchor="middle" dominantBaseline="central">
              {l.text}
            </text>
          ))}
          {hover !== null && <line x1={x(hover + 0.5)} x2={x(hover + 0.5)} y1={0} y2={height} className="hover-line" />}
        </svg>
      )}
      <span className="capacity-label" style={{ top: height ? y(100) : 0 }}>
        100% capacity
      </span>
      {hoverInfo && (
        <div className="load-tooltip" style={{ left: pct(hover! + 0.5) }}>
          {hoverInfo}
        </div>
      )}
    </div>
  );
}
