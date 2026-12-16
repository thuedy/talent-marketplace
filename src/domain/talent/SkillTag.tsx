import { LevelMeter } from './LevelMeter';
import type { SkillLevel } from './types';

interface SkillTagProps {
  name: string;
  level?: SkillLevel;
  highlight?: boolean;
}

export function SkillTag({ name, level, highlight }: SkillTagProps) {
  return (
    <span className={`skill-tag${highlight ? ' highlight' : ''}`}>
      {name}
      {level && <LevelMeter level={level} />}
    </span>
  );
}
