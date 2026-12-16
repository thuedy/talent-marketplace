import { Link } from 'react-router-dom';
import './guidedSkills.css';
import { SkillChip } from './SkillChip';
import { guidedSkillsPath } from './guidedSkillsPath';
import type { SkillSuggestion } from './skillSuggestions';

interface RecommendedSkillsProps {
  consultantId: string;
  recommendations: SkillSuggestion[];
  byAi: boolean;
  onAdd: (name: string) => void;
  listSearch?: string;
  from: 'edit' | 'profile';
}

export function RecommendedSkills({ consultantId, recommendations, byAi, onAdd, listSearch, from }: RecommendedSkillsProps) {
  if (recommendations.length === 0) return null;
  return (
    <section className="recommended" aria-labelledby={`recommended-${from}`}>
      <div className="recommended-head">
        <h3 id={`recommended-${from}`} className="sub-heading">
          Recommended for you
          {byAi && (
            <span className="ai-tag" title="Picked by AI from your projects, goals and role">
              <span aria-hidden="true">✦</span> AI
            </span>
          )}
        </h3>
        <Link to={guidedSkillsPath(consultantId)} state={{ listSearch, from }} className="small">
          More ideas →
        </Link>
      </div>
      <ul className="recommended-list">
        {recommendations.map((s) => (
          <li key={s.name}>
            <SkillChip name={s.name} onPick={onAdd} />
            <span className="recommended-reason">{s.reason}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
