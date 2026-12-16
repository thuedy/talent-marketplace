import { useState } from 'react';
import { Card } from '../../shared/components/Card';
import { LevelMeter } from '../talent/LevelMeter';
import { LevelPicker } from '../talent/LevelPicker';
import { LEVEL_DESCRIPTIONS, LEVEL_LABELS } from '../talent/skillLevels';
import type { Consultant, SkillLevel } from '../talent/types';
import './guidedSkills.css';
import { DescribeSkill } from './DescribeSkill';
import { SkillQuestions } from './SkillQuestions';
import { assess, type Answers, type QuestionKey } from './skillAssessment';
import { projectsWithSkill } from './skillSuggestions';

interface AssessStepProps {
  consultant: Consultant;
  skill: string;
  index: number;
  total: number;
  answers: Answers;
  override?: SkillLevel;
  onAnswer: (key: QuestionKey, value: number) => void;
  onFill: (answers: Answers) => void;
  onOverride: (l: SkillLevel) => void;
  onClearOverride: () => void;
  canContinue: boolean;
  onBack: () => void;
  onSkip: () => void;
  onNext: () => void;
}

export function AssessStep({
  consultant,
  skill,
  index,
  total,
  answers,
  override,
  onAnswer,
  onFill,
  onOverride,
  onClearOverride,
  canContinue,
  onBack,
  onSkip,
  onNext,
}: AssessStepProps) {
  const result = assess(answers);
  const evidence = projectsWithSkill(consultant, skill);
  const shown = override ?? result.level;
  const [adjusting, setAdjusting] = useState(override !== undefined);

  return (
    <>
      <div className="assess-progress">
        <span className="muted small">
          Skill {index + 1} of {total}
        </span>
        <div className="assess-bar" aria-hidden="true">
          <span style={{ width: `${((index + (canContinue ? 1 : 0.5)) / total) * 100}%` }} />
        </div>
      </div>

      <div className="assess-layout">
        <Card title={skill} className="assess-questions">
          {evidence.length > 0 && (
            <p className="evidence small">
              On your profile: used on {evidence.map((p) => p.name).join(' and ')}.
            </p>
          )}
          <DescribeSkill skill={skill} onFilled={onFill} />
          <SkillQuestions skill={skill} answers={answers} onAnswer={onAnswer} />
        </Card>

        <aside className="assess-result card" aria-live="polite">
          <p className="result-eyebrow">{override ? 'Your level' : 'Suggested level'}</p>
          {shown ? (
            <>
              <div className="result-level">
                <LevelMeter level={shown} />
                <span>
                  <strong>
                    {shown} · {LEVEL_LABELS[shown]}
                  </strong>
                  <span className="muted small">{LEVEL_DESCRIPTIONS[shown]}</span>
                </span>
              </div>
              {override ? (
                <p className="muted small result-note">
                  You set this yourself.
                  {result.level && result.level !== override && <> The questions suggested {LEVEL_LABELS[result.level]}.</>}{' '}
                  <button type="button" className="link-button" onClick={() => { onClearOverride(); setAdjusting(false); }}>
                    Use the suggestion
                  </button>
                </p>
              ) : (
                <ul className="result-reasons small">
                  {result.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="muted small result-empty">Answer the first two questions to see a suggestion.</p>
          )}

          <ol className="result-scale small">
            {([1, 2, 3, 4] as SkillLevel[]).map((l) => (
              <li key={l} className={shown === l ? 'on' : ''}>
                <strong>
                  {l} {LEVEL_LABELS[l]}
                </strong>
                <span className="muted">{LEVEL_DESCRIPTIONS[l]}</span>
              </li>
            ))}
          </ol>

          {adjusting ? (
            <div className="result-adjust">
              <p className="field-label">Pick the level yourself</p>
              <LevelPicker label={`Level for ${skill}`} value={override} onChange={onOverride} />
            </div>
          ) : (
            <button type="button" className="link-button result-adjust-toggle" onClick={() => setAdjusting(true)}>
              Doesn't fit? Pick the level yourself
            </button>
          )}
        </aside>
      </div>

      <div className="form-footer">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onSkip}>
            Skip {skill}
          </button>
          <button type="button" className="btn btn-primary" disabled={!canContinue} onClick={onNext}>
            {index === total - 1 ? 'Review' : 'Next skill'}
          </button>
        </div>
      </div>
    </>
  );
}
