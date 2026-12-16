import { LEVEL_LABELS, SKILL_LEVELS, levelTooltip } from './skillLevels';
import type { SkillLevel } from './types';

interface LevelPickerProps {
  /** Undefined while no level has been picked yet. */
  value: SkillLevel | undefined;
  onChange: (level: SkillLevel) => void;
  label: string;
}

/** Segmented 1–4 picker with the level word, used on Edit profile and in the guided skill check. */
export function LevelPicker({ value, onChange, label }: LevelPickerProps) {
  return (
    <div className="level-picker" role="radiogroup" aria-label={label}>
      {SKILL_LEVELS.map((l) => (
        <button
          type="button"
          key={l}
          role="radio"
          aria-checked={value === l}
          className={value === l ? 'on' : value && value > l ? 'below' : ''}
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
