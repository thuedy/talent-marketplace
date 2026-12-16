import { useState } from 'react';
import { LevelMeter } from '../talent/LevelMeter';
import { LEVEL_LABELS } from '../talent/skillLevels';
import type { Consultant, SkillLevel } from '../talent/types';
import './guidedSkills.css';
import { SkillQuestions } from './SkillQuestions';
import { assess, type Answers } from './skillAssessment';
import { projectsWithSkill } from './skillSuggestions';

interface SkillCheckProps {
  consultant: Consultant;
  skill: string;
  currentLevel: SkillLevel;
  onApply: (level: SkillLevel) => void;
  onClose: () => void;
}

/** The experience questions for one skill, inline, ending in "Set to <level>". */
export function SkillCheck({ consultant, skill, currentLevel, onApply, onClose }: SkillCheckProps) {
  const [answers, setAnswers] = useState<Answers>({});
  const result = assess(answers);
  const evidence = projectsWithSkill(consultant, skill);
  const suggested = result.level;

  return (
    <div className="skill-check" role="group" aria-label={`Check your level for ${skill}`}>
      <div className="skill-check-head">
        <strong>How well do you know {skill}?</strong>
        <span className="muted small">
          Now set to {LEVEL_LABELS[currentLevel]}.
          {evidence.length > 0 && <> Used on {evidence.map((p) => p.name).join(' and ')}.</>}
        </span>
      </div>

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
            {suggested && suggested !== currentLevel ? `Set to ${LEVEL_LABELS[suggested]}` : `Keep ${LEVEL_LABELS[currentLevel]}`}
          </button>
        </div>
      </div>
    </div>
  );
}
