import { useState } from 'react';
import { TODAY, toISO } from '../../shared/lib/dates';
import { missingFields } from './projectDrafts';
import { ProjectDraftFields } from './ProjectDraftFields';
import type { ImportResult, ReviewDraft } from './useProjectImport';

interface ProjectDraftReviewProps {
  result: ImportResult;
  onBack: () => void;
  onAdd: (drafts: ReviewDraft[]) => void;
}

export function ProjectDraftReview({ result, onBack, onAdd }: ProjectDraftReviewProps) {
  const [drafts, setDrafts] = useState(result.drafts);
  const today = toISO(TODAY);
  const chosen = drafts.filter((d) => d.include);
  const incomplete = chosen.filter((d) => missingFields(d, today).length > 0).length;

  return (
    <>
      <p className="muted small skill-check-intro">
        <span className="ai-mark" aria-hidden="true">✦</span> AI found {drafts.length} {drafts.length === 1 ? 'project' : 'projects'}. Check
        the details, untick any you don’t want, then add them.
        {result.note && <> {result.note}</>}
      </p>
      <ul className="project-drafts">
        {drafts.map((d, i) => (
          <ProjectDraftFields
            key={i}
            draft={d}
            missing={missingFields(d, today)}
            onChange={(next) => setDrafts((all) => all.map((x, j) => (j === i ? next : x)))}
          />
        ))}
      </ul>
      <div className="skill-check-foot" aria-live="polite">
        <p className={incomplete ? 'field-error' : 'muted small'}>
          {incomplete
            ? `Fill in the highlighted fields on ${incomplete} ${incomplete === 1 ? 'project' : 'projects'}.`
            : `${chosen.length} of ${drafts.length} selected.`}
        </p>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost btn-small" onClick={onBack}>
            Back
          </button>
          <button type="button" className="btn btn-primary btn-small" disabled={chosen.length === 0 || incomplete > 0} onClick={() => onAdd(chosen)}>
            Add {chosen.length} {chosen.length === 1 ? 'project' : 'projects'}
          </button>
        </div>
      </div>
    </>
  );
}
