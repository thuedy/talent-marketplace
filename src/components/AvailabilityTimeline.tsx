import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { projectById } from '../data/mock';
import { absencesFor, assignmentsFor, clampToHorizon, dailyLoad, freeOn } from '../lib/availability';
import {
  HORIZON_DAYS,
  HORIZON_END,
  TODAY,
  addMonths,
  dateAtOffset,
  dayOffset,
  diffDays,
  formatLongRange,
  formatRange,
  formatShort,
  formatWithWeekday,
} from '../lib/dates';

interface Row {
  id: string;
  kind: 'confirmed' | 'tentative' | 'absence';
  title: string;
  subtitle: string;
  barText: string;
  tooltip: string;
  from: number;
  to: number;
  startsBefore: boolean;
  endsAfter: boolean;
}

const pct = (day: number) => `${(day / HORIZON_DAYS) * 100}%`;

/** Narrowest gap (in pixels) that gets a "50% free" label in the Total booked row. */
const MIN_FREE_LABEL_PX = 70;

/** Bars too short to hold their text get the label beside them. */
const isNarrow = (r: Row) => r.to - r.from + 1 < 28;

function useRows(consultantId: string): Row[] {
  return useMemo(() => {
    const rows: Row[] = [];
    for (const asg of assignmentsFor(consultantId)) {
      const r = clampToHorizon(asg.start, asg.end);
      if (!r) continue;
      const project = projectById(asg.projectId);
      const status = asg.status === 'tentative' ? 'Tentative' : 'Confirmed';
      rows.push({
        id: asg.id,
        kind: asg.status,
        title: project?.name ?? asg.projectId,
        subtitle: `${project?.client ?? ''} · ${status}`,
        barText: `${asg.allocation}% · ${formatRange(asg.start, asg.end)}`,
        tooltip: `${project?.client}: ${project?.name}\n${status}, ${asg.allocation}%\n${formatLongRange(asg.start, asg.end)}`,
        ...r,
        startsBefore: dayOffset(asg.start) < 0,
        endsAfter: r.to === HORIZON_DAYS - 1,
      });
    }
    for (const ab of absencesFor(consultantId)) {
      const r = clampToHorizon(ab.start, ab.end);
      if (!r) continue;
      rows.push({
        id: ab.id,
        kind: 'absence',
        title: ab.type,
        subtitle: 'Absence',
        barText: formatRange(ab.start, ab.end),
        tooltip: `${ab.type}\n${formatLongRange(ab.start, ab.end)}`,
        ...r,
        startsBefore: false,
        endsAfter: r.to === HORIZON_DAYS - 1,
      });
    }
    return rows.sort((a, b) => a.from - b.from || (a.kind === 'absence' ? 1 : -1));
  }, [consultantId]);
}

function monthTicks() {
  const ticks: { day: number; label: string }[] = [];
  let m = new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 1);
  while (m < HORIZON_END) {
    const label = m.getMonth() === 0 ? `Jan ${m.getFullYear()}` : m.toLocaleDateString('en-GB', { month: 'short' });
    ticks.push({ day: diffDays(TODAY, m), label });
    m = addMonths(m, 1);
  }
  return ticks;
}

/** Track an element's size so the SVG can draw in real pixels (keeps hatching undistorted). */
function useSize<T extends HTMLElement>() {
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

function LoadStrip({ consultantId }: { consultantId: string }) {
  const load = dailyLoad(consultantId);
  const [ref, { width, height }] = useSize<HTMLDivElement>();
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
          <defs>
            <pattern id="tentative-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <rect width="7" height="7" fill="var(--accent-soft)" />
              <line x1="0" y1="0" x2="0" y2="7" stroke="var(--accent-tint)" strokeWidth="5" />
            </pattern>
            <pattern id="absence-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <rect width="7" height="7" fill="var(--absence-bg)" />
              <line x1="0" y1="0" x2="0" y2="7" stroke="var(--absence-line)" strokeWidth="3" />
            </pattern>
          </defs>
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

export function AvailabilityTimeline({ consultantId }: { consultantId: string }) {
  const rows = useRows(consultantId);
  const ticks = monthTicks();
  const load = dailyLoad(consultantId);
  const peak = Math.max(0, ...load.booked);

  return (
    <div className="timeline">
      <div className="tl-body">
        <div className="tl-grid" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t.day} className="tl-gridline" style={{ left: pct(t.day) }} />
          ))}
        </div>

        <div className="tl-row tl-axis">
          <div className="tl-label" />
          <div className="tl-track">
            <span className="tl-today">Today, {formatShort(TODAY)}</span>
            {ticks.map((t) => (
              <span key={t.day} className="tl-month" style={{ left: pct(t.day) }}>
                {t.label}
              </span>
            ))}
          </div>
        </div>

        <div className="tl-row tl-load-row">
          <div className="tl-label">
            <strong>Total booked</strong>
            <span className={peak > 100 ? 'over-text' : 'muted'}>
              {peak > 100 ? `Overbooked: peaks at ${peak}%` : `Peaks at ${peak}%`}
            </span>
          </div>
          <div className="tl-track">
            <LoadStrip consultantId={consultantId} />
          </div>
        </div>

        {rows.map((r) => (
          <div className="tl-row" key={r.id}>
            <div className="tl-label">
              <strong title={r.title}>{r.title}</strong>
              <span className="muted">{r.subtitle}</span>
            </div>
            <div className="tl-track">
              <div
                className={`tl-bar tl-bar-${r.kind}${r.startsBefore ? ' starts-before' : ''}${r.endsAfter ? ' ends-after' : ''}`}
                style={{ left: pct(r.from), width: pct(r.to - r.from + 1) }}
                title={r.tooltip}
              >
                {!isNarrow(r) && <span>{r.barText}</span>}
              </div>
              {isNarrow(r) && (
                <span className="tl-bar-outside" style={{ left: pct(r.to + 1) }}>
                  {r.barText}
                </span>
              )}
            </div>
          </div>
        ))}

        {rows.length === 0 && (
          <div className="tl-row">
            <div className="tl-label" />
            <div className="tl-track tl-empty">No assignments or absences in the next 6 months.</div>
          </div>
        )}
      </div>

      <ul className="legend">
        <li>
          <span className="swatch swatch-confirmed" /> Confirmed
        </li>
        <li>
          <span className="swatch swatch-tentative" /> Tentative
        </li>
        <li>
          <span className="swatch swatch-absence" /> Absence
        </li>
        <li>
          <span className="swatch swatch-capacity" /> 100% capacity
        </li>
        <li>
          <span className="swatch swatch-over" /> Overbooked
        </li>
        <li className="legend-hint">Hover over "Total booked" to see any day.</li>
      </ul>
    </div>
  );
}
