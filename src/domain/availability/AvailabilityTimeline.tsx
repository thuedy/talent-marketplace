import { dailyLoad, freeOn } from './availability';
import { HORIZON_DAYS, TODAY, formatShort } from '../../shared/lib/dates';
import { monthTicks, pct } from './timelineScale';
import { Row, isNarrow, useRows } from './useTimelineRows';
import { LoadStrip } from './LoadStrip';

/** Gaps this wide (days) get a "100% free" label next to the only assignment. */
const MIN_GAP_LABEL_DAYS = 30;

interface GapLabelsProps {
  row: Row;
}

/** For a single assignment: label the free time before and after it, since there's no summary row. */
function GapLabels({ row }: GapLabelsProps) {
  const gaps = [
    { from: 0, to: row.from - 1 },
    // Leave room for a label that sits beside a narrow bar.
    { from: row.to + 1 + (isNarrow(row) ? 30 : 0), to: HORIZON_DAYS - 1 },
  ].filter((g) => g.to - g.from + 1 >= MIN_GAP_LABEL_DAYS);
  return (
    <>
      {gaps.map((g) => (
        <span key={g.from} className="tl-gap-free" style={{ left: pct(g.from), width: pct(g.to - g.from + 1) }}>
          100% free
        </span>
      ))}
    </>
  );
}

interface AvailabilityTimelineProps {
  consultantId: string;
}

export function AvailabilityTimeline({ consultantId }: AvailabilityTimelineProps) {
  const rows = useRows(consultantId);
  const ticks = monthTicks();
  const load = dailyLoad(consultantId);
  const peak = Math.max(0, ...load.booked);
  const lowestFree = Math.min(...load.booked.map((_, d) => (load.absence[d] ? 100 : freeOn(load, d))));

  // With one assignment and no absences, the summary row would just repeat the assignment.
  const simple = rows.length === 1 && rows[0].kind !== 'absence';
  const has = (kind: Row['kind']) => rows.some((r) => r.kind === kind);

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

        {!simple && (
          <div className="tl-row tl-load-row">
            <div className="tl-label">
              <strong>Free capacity</strong>
              <span className={peak > 100 ? 'over-text' : 'muted'}>
                {peak > 100 ? `Overbooked: peaks at ${peak}%` : lowestFree === 100 ? 'Free the whole time' : `Lowest: ${lowestFree}% free`}
              </span>
            </div>
            <div className="tl-track">
              <LoadStrip consultantId={consultantId} />
            </div>
          </div>
        )}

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
              {simple && <GapLabels row={r} />}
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

      {/* Only what appears in this person's timeline. */}
      <ul className="legend">
        {has('confirmed') && (
          <li>
            <span className="swatch swatch-confirmed" /> Confirmed
          </li>
        )}
        {has('tentative') && (
          <li>
            <span className="swatch swatch-tentative" /> Tentative
          </li>
        )}
        {has('absence') && (
          <li>
            <span className="swatch swatch-absence" /> Absence
          </li>
        )}
        {!simple && (
          <li>
            <span className="swatch swatch-capacity" /> 100% capacity
          </li>
        )}
        {peak > 100 && (
          <li>
            <span className="swatch swatch-over" /> Overbooked
          </li>
        )}
        {!simple && <li className="legend-hint">Hover over "Free capacity" to see any day.</li>}
      </ul>
    </div>
  );
}
