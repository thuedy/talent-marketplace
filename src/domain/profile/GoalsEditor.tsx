import { Card } from '../../shared/components/Card';
import { onEnter } from '../../shared/lib/onEnter';
import { SKILL_CATALOG } from '../talent/mock';
import type { ProfileDraft } from './profileDraft';
import type { ProfileDraftActions } from './useProfileDraft';

interface GoalsEditorProps {
  formId: string;
  draft: ProfileDraft;
  actions: ProfileDraftActions;
}

export function GoalsEditor({ formId, draft, actions }: GoalsEditorProps) {
  const { growSkills, newGrow, preferred, note } = draft;
  return (
    <Card title="Development goals">
      <label className="field-label" htmlFor={`${formId}-grow`}>
        Skills to grow
      </label>
      <div className="selected-tags">
        {growSkills.map((s) => (
          <span key={s} className="removable-tag">
            {s}
            <button type="button" aria-label={`Remove ${s}`} onClick={() => actions.removeGrowSkill(s)}>
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="add-skill-row narrow">
        <input
          id={`${formId}-grow`}
          list={`${formId}-grow-catalog`}
          placeholder="e.g. Business design"
          value={newGrow}
          onChange={(e) => actions.change({ newGrow: e.target.value })}
          onKeyDown={onEnter(actions.addGrowSkill)}
        />
        <button type="button" className="btn" onClick={actions.addGrowSkill}>
          Add
        </button>
        <datalist id={`${formId}-grow-catalog`}>
          {SKILL_CATALOG.filter((n) => !growSkills.includes(n)).map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </div>

      <label className="field-label" htmlFor={`${formId}-preferred`}>
        Preferred next project
      </label>
      <textarea
        id={`${formId}-preferred`}
        rows={2}
        value={preferred}
        onChange={(e) => actions.change({ preferred: e.target.value })}
        placeholder="What kind of project, client or role would you like next?"
      />

      <label className="field-label" htmlFor={`${formId}-note`}>
        Notes for staffing <span className="muted">(optional)</span>
      </label>
      <textarea
        id={`${formId}-note`}
        rows={2}
        value={note}
        onChange={(e) => actions.change({ note: e.target.value })}
        placeholder="Anything else staffing should know, e.g. travel or part-time wishes."
      />
    </Card>
  );
}
