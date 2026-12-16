import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { Consultant } from '../talent/types';
import './guidedSkills.css';
import { SkillSearch } from './SkillSearch';
import { SuggestionGroupCard } from './SuggestionGroupCard';
import { useRecommendedSkills } from './useRecommendedSkills';
import { suggestSkills } from './skillSuggestions';

interface ChooseStepProps {
  consultant: Consultant;
  everyone: Consultant[];
  selected: string[];
  onToggle: (name: string) => void;
  onAdd: (name: string) => void;
  onNext: () => void;
  cancelPath: string;
  listSearch?: string;
}

export function ChooseStep({
  consultant,
  everyone,
  selected,
  onToggle,
  onAdd,
  onNext,
  cancelPath,
  listSearch,
}: ChooseStepProps) {
  const { recommendations, byAi } = useRecommendedSkills(consultant);
  const groups = useMemo(() => {
    const fromAi = new Set(byAi ? recommendations.map((s) => s.name.toLowerCase()) : []);
    return suggestSkills(consultant, everyone)
      .map((g) => ({ ...g, skills: g.skills.filter((s) => !fromAi.has(s.name.toLowerCase())) }))
      .filter((g) => g.skills.length > 0);
  }, [consultant, everyone, recommendations, byAi]);
  const suggested = new Set([...recommendations, ...groups.flatMap((g) => g.skills)].map((s) => s.name));
  const custom = selected.filter((s) => !suggested.has(s));

  return (
    <>
      {byAi && (
        <SuggestionGroupCard
          title="Recommended for you"
          aside={
            <span className="ai-tag" title="Picked by AI from your projects, goals and role">
              <span aria-hidden="true">✦</span> AI
            </span>
          }
          description="Picked by AI from your projects, goals and role."
          skills={recommendations}
          selected={selected}
          onToggle={onToggle}
        />
      )}
      {groups.map((g) => (
        <SuggestionGroupCard
          key={g.id}
          title={g.title}
          description={g.description}
          skills={g.skills}
          selected={selected}
          onToggle={onToggle}
        />
      ))}

      <SkillSearch
        owned={consultant.skills.map((s) => s.name)}
        selected={selected}
        extraSelected={custom}
        onToggle={onToggle}
        onAdd={onAdd}
      />

      <div className="form-footer">
        <p className="muted small" aria-live="polite">
          {selected.length === 0 ? 'Pick one or more skills to continue.' : `${selected.length} selected: ${selected.join(', ')}`}
        </p>
        <div className="form-actions">
          <Link to={cancelPath} state={{ listSearch }} className="btn btn-ghost">
            Cancel
          </Link>
          <button type="button" className="btn btn-primary" disabled={selected.length === 0} onClick={onNext}>
            Continue
          </button>
        </div>
      </div>
    </>
  );
}
