import { useId, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Card } from '../../shared/components/Card';
import { EmptyState } from '../../shared/components/EmptyState';
import { useProfiles } from '../talent/ProfileStore';
import { GoalsEditor } from './GoalsEditor';
import { SkillsEditor } from './SkillsEditor';
import { toProfileChanges } from './profileDraft';
import { useProfileDraft } from './useProfileDraft';

export function EditProfilePage() {
  const { id = '' } = useParams();
  const { getConsultant, updateConsultant } = useProfiles();
  const navigate = useNavigate();
  const location = useLocation();
  const listSearch = (location.state as { listSearch?: string } | null)?.listSearch;
  const consultant = getConsultant(id);
  const formId = useId();
  const [draft, actions] = useProfileDraft(consultant);

  if (!consultant) {
    return (
      <div className="page">
        <EmptyState title="We couldn't find this person.">
          <Link to="/" className="btn">
            Back to people
          </Link>
        </EmptyState>
      </div>
    );
  }

  const profilePath = `/people/${consultant.id}`;

  const save = (e: FormEvent) => {
    e.preventDefault();
    updateConsultant(consultant.id, toProfileChanges(draft));
    navigate(profilePath, { state: { saved: true, listSearch } });
  };

  return (
    <form className="page edit-page" onSubmit={save}>
      <Link to={profilePath} state={{ listSearch }} className="back-link">
        ← Back to profile
      </Link>
      <div className="page-head">
        <div>
          <h1>Edit profile</h1>
          <p className="muted">{consultant.name}: update your profile, skills and what you want to work on next.</p>
        </div>
      </div>

      <Card title="About me">
        <label className="field-label" htmlFor={`${formId}-about`}>
          Your background, experience and preferences, in your own words
        </label>
        <textarea
          id={`${formId}-about`}
          rows={5}
          value={draft.about}
          onChange={(e) => actions.change({ about: e.target.value })}
          placeholder="e.g. 8 years in service design, mostly in healthcare and the public sector. I enjoy research-heavy projects and coaching juniors. Happy to travel within the Nordics."
        />
        <p className="hint">Shown at the top of your profile. Leave an empty line between paragraphs.</p>
      </Card>

      <SkillsEditor formId={formId} consultantId={consultant.id} listSearch={listSearch} draft={draft} actions={actions} />
      <GoalsEditor formId={formId} draft={draft} actions={actions} />

      <div className="form-footer">
        <p className="muted small">Changes are kept for this browser session only.</p>
        <div className="form-actions">
          <Link to={profilePath} state={{ listSearch }} className="btn btn-ghost">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary">
            Save changes
          </button>
        </div>
      </div>
    </form>
  );
}
