import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { projectById } from '../data/mock';
import type { Consultant } from '../data/types';
import { absencesFor, assignmentsFor, dailyLoad, freeOn, type DailyLoad } from '../lib/availability';
import { HORIZON_DAYS, TODAY, dateAtOffset, dayOffset, formatRange, formatShort, formatWithWeekday, toISO } from '../lib/dates';
import { topSkills } from '../lib/skills';
import { HatchPatterns, monthTicks, pct, useSize } from './timelineShared';
import { Avatar, SkillTag } from './ui';

/** Days the availability filter checks from its "from" date (see matchesAvailability). */
const FILTER_WINDOW_DAYS = 28;
/** Narrowest stretch (px) that gets a "60% free" / "Overbooked" label. */
const MIN_LABEL_PX = 62;
const STRIP_H = 30;
const HATCH = 'pt-';

/** A stretch of days with the same booking, tentative share and absence. */
interface Run {
  from: number;
  to: number; // inclusive
  booked: number;
  tentative: number;
  absent: boolean;
}

function runsFor(load: DailyLoad): Run[] {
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
function dayDetails(consultantId: string, load: DailyLoad, day: number): string[] {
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

function Strip({ consultantId, width }: { consultantId: string; width: number }) {
  const load = dailyLoad(consultantId);
  const runs = useMemo(() => runsFor(load), [load]);
  const [hover, setHover] = useState<{ day: number; x: number; y: number } | null>(null);

  const x = (d: number) => (d / HORIZON_DAYS) * width;
  const h = (v: number) => (Math.min(100, v) / 100) * STRIP_H;

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const day = Math.min(HORIZON_DAYS - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * HORIZON_DAYS)));
    setHover({ day, x: e.clientX, y: rect.top });
  };

  return (
    <div className="pt-strip" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
      {width > 0 && (
        <svg width={width} height={STRIP_H} aria-hidden="true">
          {runs.map((r) => {
            const rx = x(r.from);
            const rw = x(r.to + 1) - rx;
            const roomy = rw >= MIN_LABEL_PX;
            if (r.absent) {
              return <rect key={r.from} x={rx} y={0} width={rw} height={STRIP_H} fill={`url(#${HATCH}absence-hatch)`} />;
            }
            if (r.booked > 100) {
              return (
                <g key={r.from}>
                  <rect x={rx} y={0} width={rw} height={STRIP_H} className="pt-over" />
                  {roomy && (
                    <text x={rx + rw / 2} y={STRIP_H / 2} className="pt-over-label" textAnchor="middle" dominantBaseline="central">
                      {r.booked}% booked
                    </text>
                  )}
                </g>
              );
            }
            const free = 100 - r.booked;
            const confirmedH = h(r.booked - r.tentative);
            const tentativeH = h(r.booked) - confirmedH;
            return (
              <g key={r.from}>
                {free > 0 && <rect x={rx} y={0} width={rw} height={STRIP_H - h(r.booked)} className="pt-free" />}
                {tentativeH > 0 && (
                  <rect x={rx} y={STRIP_H - confirmedH - tentativeH} width={rw} height={tentativeH} fill={`url(#${HATCH}tentative-hatch)`} />
                )}
                {confirmedH > 0 && <rect x={rx} y={STRIP_H - confirmedH} width={rw} height={confirmedH} className="pt-booked" />}
                {free > 0 && roomy && (
                  <text x={rx + rw / 2} y={STRIP_H / 2} className="free-label pt-free-label" textAnchor="middle" dominantBaseline="central">
                    {free}% free
                  </text>
                )}
              </g>
            );
          })}
          {hover && <line x1={x(hover.day + 0.5)} x2={x(hover.day + 0.5)} y1={0} y2={STRIP_H} className="hover-line" />}
        </svg>
      )}
      {hover && (
        <div className="pt-tooltip" style={{ left: hover.x, top: hover.y }} role="tooltip">
          {dayDetails(consultantId, load, hover.day).map((line, i) => (
            <div key={i} className={i === 0 ? 'pt-tooltip-date' : undefined}>
              {line}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Today's availability in words, for the screen-reader label of a row. */
function rowSummary(consultantId: string): string {
  const load = dailyLoad(consultantId);
  const free = freeOn(load, 0);
  const absNow = absencesFor(consultantId).find((a) => dayOffset(a.start) <= 0 && dayOffset(a.end) >= 0);
  if (absNow) return `${absNow.type} today`;
  if (load.booked[0] > 100) return `Overbooked today (${load.booked[0]}%)`;
  return `${free}% free today`;
}

export function PeopleTimeline({
  consultants,
  highlightSkills,
  from,
  showWindow,
}: {
  consultants: Consultant[];
  highlightSkills: string[];
  /** ISO "from" date of the availability filter. */
  from: string;
  /** Highlight the 4 weeks the availability filter checks. */
  showWindow: boolean;
}) {
  const location = useLocation();
  const ticks = monthTicks();
  const [trackRef, { width }] = useSize<HTMLDivElement>();

  const windowFrom = Math.max(0, dayOffset(from));
  const windowTo = Math.min(HORIZON_DAYS, windowFrom + FILTER_WINDOW_DAYS);
  const windowLabel = windowFrom === 0 ? 'Next 4 weeks' : `4 weeks from ${formatShort(from)}`;

  return (
    <div className="people-timeline">
      {/* One set of hatch patterns for every row's SVG. */}
      <svg width="0" height="0" className="pt-defs" aria-hidden="true">
        <HatchPatterns prefix={HATCH} />
      </svg>

      <div className="pt-head">
        <div className="pt-label pt-head-label">Next 6 months</div>
        <div className="pt-track pt-head-track" ref={trackRef}>
          {ticks.map((t) => (
            <span key={t.day} className="pt-month" style={{ left: pct(t.day) }}>
              {t.label}
            </span>
          ))}
          <span className="pt-today-label">
            Today, {formatShort(TODAY)}
            {showWindow && windowFrom === 0 && <span className="pt-window-label pt-window-inline">{windowLabel}</span>}
          </span>
          {showWindow && windowFrom > 0 && (
            <span className="pt-window-label" style={{ left: pct(windowFrom) }}>
              {windowLabel}
            </span>
          )}
        </div>
      </div>

      <div className="pt-body">
        <div className="pt-overlay" aria-hidden="true">
          {showWindow && <span className="pt-window" style={{ left: pct(windowFrom), width: pct(windowTo - windowFrom) }} />}
          {ticks.map((t) => (
            <span key={t.day} className="pt-gridline" style={{ left: pct(t.day) }} />
          ))}
          <span className="pt-today" />
        </div>

        {consultants.map((c) => (
          <Link
            key={c.id}
            to={`/people/${c.id}`}
            state={{ listSearch: location.search }}
            className="pt-row"
            aria-label={`${c.name}, ${c.seniority} ${c.role}. ${rowSummary(c.id)}. Open profile`}
          >
            <div className="pt-label">
              <Avatar consultant={c} size={34} />
              <div className="pt-person">
                <strong>{c.name}</strong>
                <span className="muted">
                  {c.seniority} {c.role}
                </span>
                <span className="pt-skills">
                  {topSkills(c, highlightSkills).map((s) => (
                    <SkillTag key={s.name} name={s.name} highlight={highlightSkills.includes(s.name)} />
                  ))}
                </span>
              </div>
            </div>
            <div className="pt-track">
              <Strip consultantId={c.id} width={width} />
            </div>
          </Link>
        ))}
      </div>

      <ul className="legend pt-legend">
        <li>
          <span className="swatch swatch-free" /> Free
        </li>
        <li>
          <span className="swatch swatch-booked" /> Booked
        </li>
        <li>
          <span className="swatch swatch-tentative" /> Tentative
        </li>
        <li>
          <span className="swatch swatch-absence" /> Absence
        </li>
        <li>
          <span className="swatch swatch-over" /> Overbooked
        </li>
        {showWindow && (
          <li>
            <span className="swatch swatch-window" /> Availability filter period
          </li>
        )}
        <li className="legend-hint">Grey height shows how much is booked each day. Hover for details.</li>
      </ul>
    </div>
  );
}
