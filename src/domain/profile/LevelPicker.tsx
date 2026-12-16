import { LEVEL_LABELS, SKILL_LEVELS, levelTooltip } from '../talent/skillLevels';
import type { SkillLevel } from '../talent/types';

interface LevelPickerProps {
  value: SkillLevel;
  onChange: (level: SkillLevel) => void;
  label: string;
}

export function LevelPicker({ value, onChange, label }: LevelPickerProps) {
  return (
    <div className="level-picker" role="radiogroup" aria-label={label}>
      {SKILL_LEVELS.map((l) => (
        <button
          type="button"
          key={l}
          role="radio"
          aria-checked={value === l}
          className={value === l ? 'on' : value > l ? 'below' : ''}
          title={levelTooltip(l)}
          onClick={() => onChange(l)}
        >
          <span className="level-num">{l}</span>
          <span className="level-word">{LEVEL_LABELS[l]}</span>
        </button>
      ))}
    </div>
  );
}
