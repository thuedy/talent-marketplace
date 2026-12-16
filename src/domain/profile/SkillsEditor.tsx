import { Fragment, useState } from 'react';
import { Card } from '../../shared/components/Card';
import { onEnter } from '../../shared/lib/onEnter';
import { SKILL_CATALOG } from '../talent/mock';
import { LEVEL_DESCRIPTIONS, LEVEL_LABELS, SKILL_LEVELS } from '../talent/skillLevels';
import { RecommendedSkills } from '../skill-assessment/RecommendedSkills';
import { SkillCheck } from '../skill-assessment/SkillCheck';
import { useRecommendedSkills } from '../skill-assessment/useRecommendedSkills';
import { LevelPicker } from '../talent/LevelPicker';
import type { Consultant } from '../talent/types';
import type { ProfileDraft } from './profileDraft';
import type { ProfileDraftActions } from './useProfileDraft';

interface SkillsEditorProps {
  formId: string;
  consultant: Consultant;
  listSearch?: string;
  draft: ProfileDraft;
  actions: ProfileDraftActions;
}

export function SkillsEditor({ formId, consultant, listSearch, draft, actions }: SkillsEditorProps) {
  const { skills, newSkill, newLevel, skillError } = draft;
  const recommendations = useRecommendedSkills(consultant, skills);
  const [checking, setChecking] = useState<string | null>(null);

  const addRecommended = (name: string) => {
    actions.addSuggestedSkill(name);
    setChecking(name);
  };

  return (
    <Card title="Skills" aside={<span className="muted small">{skills.length} skills</span>}>
      <ul className="level-guide">
        {SKILL_LEVELS.map((l) => (
          <li key={l}>
            <strong>
              {l} {LEVEL_LABELS[l]}
            </strong>
            <span className="muted">{LEVEL_DESCRIPTIONS[l]}</span>
          </li>
        ))}
      </ul>

      <ul className="skill-editor">
        {skills.map((s, i) => (
          <Fragment key={s.name}>
            <li className={checking === s.name ? 'checking' : undefined}>
              <span className="skill-name">{s.name}</span>
              <LevelPicker label={`Level for ${s.name}`} value={s.level} onChange={(level) => actions.setSkillLevel(i, level)} />
              <span className="skill-row-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  aria-expanded={checking === s.name}
                  onClick={() => setChecking(checking === s.name ? null : s.name)}
                >
                  Reassess
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => actions.removeSkill(i)}
                  aria-label={`Remove ${s.name}`}
                >
                  Remove
                </button>
              </span>
            </li>
            {checking === s.name && (
              <li className="skill-check-row">
                <SkillCheck
                  consultant={consultant}
                  skill={s.name}
                  currentLevel={s.level}
                  onApply={(level) => {
                    actions.setSkillLevel(i, level);
                    setChecking(null);
                  }}
                  onClose={() => setChecking(null)}
                />
              </li>
            )}
          </Fragment>
        ))}
        {skills.length === 0 && <li className="muted">No skills yet. Add one below.</li>}
      </ul>

      <RecommendedSkills
        consultantId={consultant.id}
        recommendations={recommendations}
        onAdd={addRecommended}
        listSearch={listSearch}
        from="edit"
      />

      <div className="add-skill">
        <label className="field-label" htmlFor={`${formId}-new-skill`}>
          Add a skill
        </label>
        <div className="add-skill-row">
          <input
            id={`${formId}-new-skill`}
            list={`${formId}-catalog`}
            placeholder="e.g. Accessibility"
            value={newSkill}
            onChange={(e) => actions.change({ newSkill: e.target.value, skillError: '' })}
            onKeyDown={onEnter(actions.addSkill)}
          />
          <LevelPicker label="Level for new skill" value={newLevel} onChange={(level) => actions.change({ newLevel: level })} />
          <button type="button" className="btn" onClick={actions.addSkill}>
            Add skill
          </button>
        </div>
        {skillError && (
          <p className="field-error" role="alert">
            {skillError}
          </p>
        )}
        <datalist id={`${formId}-catalog`}>
          {SKILL_CATALOG.filter((name) => !skills.some((s) => s.name === name)).map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </div>
    </Card>
  );
}
