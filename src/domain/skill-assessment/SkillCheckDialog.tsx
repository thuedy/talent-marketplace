import { useState } from 'react';
import { Modal } from '../../shared/components/Modal';
import { LevelMeter } from '../talent/LevelMeter';
import { LEVEL_LABELS } from '../talent/skillLevels';
import type { Consultant, SkillLevel } from '../talent/types';
import './guidedSkills.css';
import { DescribeSkill } from './DescribeSkill';
import { SkillQuestions } from './SkillQuestions';
import { assess, type Answers } from './skillAssessment';
import { projectsWithSkill } from './skillSuggestions';

interface SkillCheckDialogProps {
  consultant: Consultant;
  skill: string;
  /** The level on the profile now; undefined when the skill is being added. */
  currentLevel?: SkillLevel;
  onApply: (level: SkillLevel) => void;
  onClose: () => void;
}

function applyLabel(suggested: SkillLevel, currentLevel: SkillLevel | undefined): string {
  if (currentLevel === undefined) return `Add as ${LEVEL_LABELS[suggested]}`;
  return suggested === currentLevel ? `Keep ${LEVEL_LABELS[currentLevel]}` : `Set to ${LEVEL_LABELS[suggested]}`;
}

/** The experience questions for one skill in a popup, ending in "Add as" / "Set to" the suggested level. */
export function SkillCheckDialog({ consultant, skill, currentLevel, onApply, onClose }: SkillCheckDialogProps) {
  const [answers, setAnswers] = useState<Answers>({});
  const result = assess(answers);
  const evidence = projectsWithSkill(consultant, skill);
  const suggested = result.level;

  return (
    <Modal title={currentLevel === undefined ? `Add ${skill}` : `Reassess ${skill}`} onClose={onClose}>
      <p className="muted small skill-check-intro">
        {currentLevel === undefined ? 'Answer four quick questions and we suggest a level.' : `Now set to ${LEVEL_LABELS[currentLevel]}.`}
        {evidence.length > 0 && <> Used on {evidence.map((p) => p.name).join(' and ')}.</>}
      </p>

      <DescribeSkill skill={skill} onFilled={setAnswers} />

      <SkillQuestions skill={skill} answers={answers} onAnswer={(key, value) => setAnswers((a) => ({ ...a, [key]: value }))} />

      <div className="skill-check-foot" aria-live="polite">
        {suggested ? (
          <p className="skill-check-result">
            <LevelMeter level={suggested} />
            <span>
              <strong>Suggested: {LEVEL_LABELS[suggested]}</strong>
              <span className="muted small">{result.reasons.at(-1)}</span>
            </span>
          </p>
        ) : (
          <p className="muted small">Answer the first two questions to see a suggested level.</p>
        )}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost btn-small" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary btn-small"
            disabled={!suggested}
            onClick={() => (suggested ? onApply(suggested) : undefined)}
          >
            {suggested ? applyLabel(suggested, currentLevel) : currentLevel === undefined ? 'Add' : `Keep ${LEVEL_LABELS[currentLevel]}`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
