import { useMemo, useState } from 'react';
import { dailyLoad } from '../availability/availability';
import { HORIZON_DAYS } from '../../shared/lib/dates';
import { dayDetails, runsFor } from './timelineRuns';

/** Narrowest stretch (px) that gets a "60% free" / "Overbooked" label. */
const MIN_LABEL_PX = 62;
const STRIP_H = 30;
export const HATCH = 'pt-';

interface PersonLoadStripProps {
  consultantId: string;
  width: number;
}

export function PersonLoadStrip({ consultantId, width }: PersonLoadStripProps) {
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
