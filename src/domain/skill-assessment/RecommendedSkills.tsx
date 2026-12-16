import { Link } from 'react-router-dom';
import './guidedSkills.css';
import { guidedSkillsPath } from './guidedSkillsPath';
import type { SkillSuggestion } from './skillSuggestions';

interface RecommendedSkillsProps {
  consultantId: string;
  recommendations: SkillSuggestion[];
  onAdd: (name: string) => void;
  listSearch?: string;
  from: 'edit' | 'profile';
}

export function RecommendedSkills({ consultantId, recommendations, onAdd, listSearch, from }: RecommendedSkillsProps) {
  if (recommendations.length === 0) return null;
  return (
    <section className="recommended" aria-labelledby={`recommended-${from}`}>
      <div className="recommended-head">
        <h3 id={`recommended-${from}`} className="sub-heading">
          Recommended for you
        </h3>
        <Link to={guidedSkillsPath(consultantId)} state={{ listSearch, from }} className="small">
          More ideas →
        </Link>
      </div>
      <ul className="recommended-list">
        {recommendations.map((s) => (
          <li key={s.name}>
            <button type="button" className="recommended-add" onClick={() => onAdd(s.name)} aria-label={`Add ${s.name}`}>
              +
            </button>
            <span className="recommended-text">
              <span className="recommended-name">
                <strong>{s.name}</strong>
                <span className="recommended-tag">{s.tag}</span>
              </span>
              <span className="muted small">{s.reason}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
