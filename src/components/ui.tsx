import type { ReactNode } from 'react';
import type { Consultant, SkillLevel } from '../data/types';
import { levelTooltip } from '../data/types';
import { availabilitySummary } from '../lib/availability';

export function Avatar({ consultant, size = 44 }: { consultant: Consultant; size?: number }) {
  const initials = consultant.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  return (
    <span
      className={`avatar avatar-${consultant.practice.toLowerCase()}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/**
 * Four bars for a skill level, with a tooltip like "Strong – Can lead the work and coach others".
 * `focusable` lets keyboard users open the tooltip; leave it off inside links (cards).
 */
export function LevelMeter({ level, focusable = false }: { level: SkillLevel; focusable?: boolean }) {
  const tip = levelTooltip(level);
  return (
    <span
      className="level-meter has-tooltip"
      data-tooltip={tip}
      role="img"
      aria-label={`Level ${level} of 4: ${tip}`}
      tabIndex={focusable ? 0 : undefined}
    >
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={i <= level ? 'on' : ''} />
      ))}
    </span>
  );
}

export function SkillTag({ name, level, highlight }: { name: string; level?: SkillLevel; highlight?: boolean }) {
  return (
    <span className={`skill-tag${highlight ? ' highlight' : ''}`}>
      {name}
      {level && <LevelMeter level={level} />}
    </span>
  );
}

export function AvailabilityChip({ consultantId, showDetail = false }: { consultantId: string; showDetail?: boolean }) {
  const summary = availabilitySummary(consultantId);
  return (
    <span className="availability">
      <span className={`chip chip-${summary.tone}`}>
        <span className="chip-dot" aria-hidden="true" />
        <span>
          <span className="chip-label">{summary.label}</span>
          {summary.tentative && (
            <>
              {' '}
              <span className="chip-tentative">({summary.tentative})</span>
            </>
          )}
        </span>
      </span>
      {showDetail && summary.detail && <span className="availability-detail">{summary.detail}</span>}
    </span>
  );
}

export function Card({ title, aside, children, className = '' }: { title?: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || aside) && (
        <header className="card-header">
          {title && <h2>{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <p className="empty-title">{title}</p>
      {children}
    </div>
  );
}
