import { LevelMeter } from '../talent/LevelMeter';
import { LEVEL_LABELS } from '../talent/skillLevels';
import type { Skill } from '../talent/types';
import { SkillRowActions } from './SkillRowActions';

interface ProfileSkillListProps {
  skills: Skill[];
  skillsToGrow: string[];
  /** Given only when the viewer may change these skills. */
  onReassess?: (name: string) => void;
  onRemove?: (name: string) => void;
}

export function ProfileSkillList({ skills, skillsToGrow, onReassess, onRemove }: ProfileSkillListProps) {
  const growing = new Set(skillsToGrow.map((s) => s.toLowerCase()));
  return (
    <ul className="skill-list">
      {skills.map((s) => (
        <li key={s.name}>
          <span className="skill-name">
            {s.name}
            {growing.has(s.name.toLowerCase()) && (
              <span className="growing-tag" title="Also listed under skills to grow">
                Growing
              </span>
            )}
          </span>
          <LevelMeter level={s.level} focusable />
          <span className="skill-level muted">{LEVEL_LABELS[s.level]}</span>
          {onReassess && onRemove && (
            <SkillRowActions skill={s.name} onReassess={() => onReassess(s.name)} onRemove={() => onRemove(s.name)} />
          )}
        </li>
      ))}
    </ul>
  );
}
