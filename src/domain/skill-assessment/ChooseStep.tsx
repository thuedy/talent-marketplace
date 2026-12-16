import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../shared/components/Card';
import type { Consultant } from '../talent/types';
import './guidedSkills.css';
import { SkillSearch } from './SkillSearch';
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
  const groups = useMemo(() => suggestSkills(consultant, everyone), [consultant, everyone]);
  const suggested = new Set(groups.flatMap((g) => g.skills.map((s) => s.name)));
  const custom = selected.filter((s) => !suggested.has(s));

  return (
    <>
      {groups.map((g) => (
        <Card key={g.id} title={g.title} className="suggestion-group">
          <p className="muted small suggestion-desc">{g.description}</p>
          <ul className="suggestion-grid">
            {g.skills.map((s) => {
              const on = selected.includes(s.name);
              return (
                <li key={s.name}>
                  <button type="button" className={`suggestion${on ? ' on' : ''}`} aria-pressed={on} onClick={() => onToggle(s.name)}>
                    <span className="suggestion-check" aria-hidden="true">
                      {on ? '✓' : '+'}
                    </span>
                    <span>
                      <strong>{s.name}</strong>
                      <span className="muted small">{s.reason}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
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
