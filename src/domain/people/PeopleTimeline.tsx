import { Link, useLocation } from 'react-router-dom';
import type { Consultant } from '../talent/types';
import { HORIZON_DAYS, TODAY, dayOffset, formatShort } from '../../shared/lib/dates';
import { topSkills } from '../talent/topSkills';
import { HatchPatterns } from '../availability/HatchPatterns';
import { monthTicks, pct } from '../availability/timelineScale';
import { useElementSize } from '../../shared/hooks/useElementSize';
import { Avatar } from '../talent/Avatar';
import { SkillTag } from '../talent/SkillTag';
import { rowSummary } from './timelineRuns';
import { PersonLoadStrip, HATCH } from './PersonLoadStrip';

/** Days the availability filter checks from its "from" date (see matchesAvailability). */
const FILTER_WINDOW_DAYS = 28;

interface PeopleTimelineProps {
  consultants: Consultant[];
  highlightSkills: string[];
  /** ISO "from" date of the availability filter. */
  from: string;
  /** Highlight the 4 weeks the availability filter checks. */
  showWindow: boolean;
}

export function PeopleTimeline({
  consultants,
  highlightSkills,
  from,
  showWindow,
}: PeopleTimelineProps) {
  const location = useLocation();
  const ticks = monthTicks();
  const [trackRef, { width }] = useElementSize<HTMLDivElement>();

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
              <PersonLoadStrip consultantId={c.id} width={width} />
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
