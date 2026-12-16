import { useId } from 'react';
import type { DraftField } from './projectDrafts';
import type { ReviewDraft } from './useProjectImport';

interface ProjectDraftFieldsProps {
  draft: ReviewDraft;
  missing: DraftField[];
  onChange: (draft: ReviewDraft) => void;
}

export function ProjectDraftFields({ draft, missing, onChange }: ProjectDraftFieldsProps) {
  const id = useId();
  const set = <K extends keyof ReviewDraft>(key: K, value: ReviewDraft[K]) => onChange({ ...draft, [key]: value });
  const invalid = (field: DraftField) => draft.include && missing.includes(field);

  return (
    <li className={`project-draft${draft.include ? '' : ' excluded'}`}>
      <label className="project-draft-include">
        <input type="checkbox" checked={draft.include} onChange={(e) => set('include', e.target.checked)} />
        <span>
          <strong>{draft.name || 'Untitled project'}</strong>
          {draft.listed && <span className="muted small"> · already on your profile</span>}
        </span>
      </label>

      {draft.include && (
        <div className="project-draft-grid">
          <label className="field-label" htmlFor={`${id}-name`}>Project</label>
          <input id={`${id}-name`} value={draft.name} aria-invalid={invalid('name')} onChange={(e) => set('name', e.target.value)} />
          <label className="field-label" htmlFor={`${id}-client`}>Client</label>
          <input id={`${id}-client`} value={draft.client} onChange={(e) => set('client', e.target.value)} />
          <label className="field-label" htmlFor={`${id}-role`}>Your role</label>
          <input id={`${id}-role`} value={draft.role} onChange={(e) => set('role', e.target.value)} />
          <span className="field-label">When</span>
          <span className="project-draft-dates">
            <input type="month" aria-label="Start month" value={draft.start} aria-invalid={invalid('start')} onChange={(e) => set('start', e.target.value)} />
            <span aria-hidden="true">–</span>
            <input
              type="month"
              aria-label="End month"
              value={draft.end}
              disabled={draft.ongoing}
              aria-invalid={invalid('end')}
              onChange={(e) => set('end', e.target.value)}
            />
            <label className="small">
              <input type="checkbox" checked={draft.ongoing} onChange={(e) => set('ongoing', e.target.checked)} /> Ongoing
            </label>
          </span>
          <label className="field-label" htmlFor={`${id}-summary`}>What you did</label>
          <textarea id={`${id}-summary`} rows={2} value={draft.summary} onChange={(e) => set('summary', e.target.value)} />
          {draft.skills.length > 0 && (
            <>
              <span className="field-label">Skills used</span>
              <span className="selected-tags">
                {draft.skills.map((skill) => (
                  <span key={skill} className="removable-tag">
                    {skill}
                    <button type="button" aria-label={`Remove ${skill}`} onClick={() => set('skills', draft.skills.filter((s) => s !== skill))}>
                      ×
                    </button>
                  </span>
                ))}
              </span>
            </>
          )}
        </div>
      )}
    </li>
  );
}
