import { Card } from '../../shared/components/Card';
import { LevelMeter } from '../talent/LevelMeter';
import { LEVEL_LABELS } from '../talent/skillLevels';
import type { SkillLevel } from '../talent/types';
import './guidedSkills.css';

interface ReviewStepProps {
  skills: string[];
  levelOf: (s: string) => SkillLevel | undefined;
  isOverride: (s: string) => boolean;
  reasonsOf: (s: string) => string[];
  onEdit: (i: number) => void;
  onRemove: (s: string) => void;
  onBack: () => void;
  onSave: () => void;
}

export function ReviewStep({
  skills,
  levelOf,
  isOverride,
  reasonsOf,
  onEdit,
  onRemove,
  onBack,
  onSave,
}: ReviewStepProps) {
  return (
    <>
      <Card title="Skills to add" aside={<span className="muted small">{skills.length} skills</span>}>
        <ul className="review-list">
          {skills.map((s, i) => {
            const level = levelOf(s);
            return (
              <li key={s}>
                <div>
                  <strong>{s}</strong>
                  <p className="muted small">{isOverride(s) ? 'Level set by you' : reasonsOf(s).at(-1)}</p>
                </div>
                {level && (
                  <span className="review-level">
                    <LevelMeter level={level} focusable />
                    <span>{LEVEL_LABELS[level]}</span>
                  </span>
                )}
                <span className="review-actions">
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => onEdit(i)}>
                    Change
                  </button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => onRemove(s)} aria-label={`Remove ${s}`}>
                    Remove
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="form-footer">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button type="button" className="btn btn-primary" onClick={onSave}>
          Add {skills.length} {skills.length === 1 ? 'skill' : 'skills'} to my profile
        </button>
      </div>
    </>
  );
}
