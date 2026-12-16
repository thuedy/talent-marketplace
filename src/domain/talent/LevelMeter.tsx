import { MAX_SKILL_LEVEL, SKILL_LEVELS, levelTooltip } from './skillLevels';
import type { SkillLevel } from './types';

interface LevelMeterProps {
  level: SkillLevel;
  /** Lets keyboard users open the tooltip; leave it off inside links (cards). */
  focusable?: boolean;
}

export function LevelMeter({ level, focusable = false }: LevelMeterProps) {
  const tip = levelTooltip(level);
  return (
    <span
      className="level-meter has-tooltip"
      data-tooltip={tip}
      role="img"
      aria-label={`Level ${level} of ${MAX_SKILL_LEVEL}: ${tip}`}
      tabIndex={focusable ? 0 : undefined}
    >
      {SKILL_LEVELS.map((i) => (
        <span key={i} className={i <= level ? 'on' : ''} />
      ))}
    </span>
  );
}
