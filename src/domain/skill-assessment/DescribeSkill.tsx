import { useId, useState } from 'react';
import { MIN_DESCRIPTION_LENGTH } from './skillAiContract';
import type { Answers } from './skillAssessment';
import { useSkillLevelAi } from './useSkillLevelAi';

interface DescribeSkillProps {
  skill: string;
  onFilled: (answers: Answers) => void;
}

export function DescribeSkill({ skill, onFilled }: DescribeSkillProps) {
  const id = useId();
  const [description, setDescription] = useState('');
  const { status, fillFrom } = useSkillLevelAi(skill);
  const working = status.state === 'working';
  const tooShort = description.trim().length < MIN_DESCRIPTION_LENGTH;

  const fill = async () => {
    const answers = await fillFrom(description);
    if (answers) onFilled(answers);
  };

  return (
    <section className="describe-skill" aria-labelledby={`${id}-label`}>
      <label id={`${id}-label`} className="field-label" htmlFor={`${id}-text`}>
        <span className="ai-mark" aria-hidden="true">✦</span> Describe it in your own words
        <span className="muted small"> · AI fills in the answers below</span>
      </label>
      <textarea
        id={`${id}-text`}
        rows={3}
        value={description}
        placeholder={`e.g. Where you used ${skill}, what your part was, whether you’ve taught others, and when`}
        onChange={(e) => setDescription(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !tooShort) void fill();
        }}
      />
      <div className="describe-skill-foot" aria-live="polite">
        {status.state === 'failed' && <p className="field-error">{status.message}</p>}
        {status.state === 'done' && (
          <p className="muted small">
            {status.evidence} Check the answers below before you save.
          </p>
        )}
        <button type="button" className="btn btn-small" disabled={tooShort || working} onClick={() => void fill()}>
          {working ? 'Reading…' : 'Fill in the answers'}
        </button>
      </div>
    </section>
  );
}
