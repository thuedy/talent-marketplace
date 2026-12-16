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
            <button type="button" className="recommended-chip" onClick={() => onAdd(s.name)} aria-label={`Add ${s.name}`}>
              <span aria-hidden="true">+</span>
              {s.name}
            </button>
            <span className="recommended-reason">{s.reason}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
