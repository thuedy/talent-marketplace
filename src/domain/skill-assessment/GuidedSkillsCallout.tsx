import { Link } from 'react-router-dom';
import { guidedSkillsPath } from './guidedSkillsPath';

interface GuidedSkillsCalloutProps {
  consultantId: string;
  listSearch?: string;
}

export function GuidedSkillsCallout({ consultantId, listSearch }: GuidedSkillsCalloutProps) {
  return (
    <div className="guided-callout">
      <div>
        <strong>Not sure which level fits?</strong>
        <p className="muted small">Answer a few questions about your experience and get a suggested level, plus skill ideas from your projects.</p>
      </div>
      <Link to={guidedSkillsPath(consultantId)} state={{ listSearch, from: 'edit' }} className="btn">
        Add skills with guidance
      </Link>
    </div>
  );
}
