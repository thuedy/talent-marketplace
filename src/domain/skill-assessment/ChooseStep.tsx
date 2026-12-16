import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../shared/components/Card';
import { SKILL_CATALOG } from '../talent/mock';
import type { Consultant } from '../talent/types';
import './guidedSkills.css';
import { suggestSkills } from './skillSuggestions';

function normalise(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  return SKILL_CATALOG.find((s) => s.toLowerCase() === trimmed.toLowerCase()) ?? trimmed;
}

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
  const formId = useId();
  const groups = useMemo(() => suggestSkills(consultant, everyone), [consultant, everyone]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const owned = new Set(consultant.skills.map((s) => s.name.toLowerCase()));
  const suggested = new Set(groups.flatMap((g) => g.skills.map((s) => s.name)));
  const custom = selected.filter((s) => !suggested.has(s));

  const addTyped = () => {
    const name = normalise(query);
    if (!name) return setError('Type or pick a skill name.');
    if (owned.has(name.toLowerCase())) return setError(`${name} is already on your profile. Change its level on Edit profile.`);
    onAdd(name);
    setQuery('');
    setError('');
  };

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

      <Card title="Something else?">
        <label className="field-label" htmlFor={`${formId}-search`}>
          Search all skills, or type your own
        </label>
        <div className="add-skill-row narrow">
          <input
            id={`${formId}-search`}
            list={`${formId}-catalog`}
            placeholder="e.g. Accessibility"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addTyped();
              }
            }}
          />
          <button type="button" className="btn" onClick={addTyped}>
            Add
          </button>
          <datalist id={`${formId}-catalog`}>
            {SKILL_CATALOG.filter((n) => !owned.has(n.toLowerCase()) && !selected.includes(n)).map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </div>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        {custom.length > 0 && (
          <div className="selected-tags">
            {custom.map((s) => (
              <span key={s} className="removable-tag">
                {s}
                <button type="button" aria-label={`Remove ${s}`} onClick={() => onToggle(s)}>
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </Card>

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
