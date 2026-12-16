import { useId, useState } from 'react';
import { Card } from '../../shared/components/Card';
import { SKILL_CATALOG } from '../talent/mock';
import { AllSkillsList } from './AllSkillsList';
import { SkillChip } from './SkillChip';
import { matchSkills } from './skillMatches';

interface SkillSearchProps {
  owned: string[];
  selected: string[];
  /** Selected skills not shown among the suggestions above, listed here so they can be removed. */
  extraSelected: string[];
  onToggle: (name: string) => void;
  onAdd: (name: string) => void;
}

function normalise(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  return SKILL_CATALOG.find((s) => s.toLowerCase() === trimmed.toLowerCase()) ?? trimmed;
}

export function SkillSearch({ owned, selected, extraSelected, onToggle, onAdd }: SkillSearchProps) {
  const inputId = useId();
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const ownedNames = new Set(owned.map((s) => s.toLowerCase()));
  const matches = matchSkills(SKILL_CATALOG, query, owned);
  const typed = normalise(query);
  const typedIsNew = typed !== '' && !SKILL_CATALOG.some((s) => s.toLowerCase() === typed.toLowerCase());

  const addTyped = () => {
    if (!typed) return setError('Type or pick a skill name.');
    if (ownedNames.has(typed.toLowerCase())) return setError(`${typed} is already on your profile. You can reassess it there.`);
    onAdd(typed);
    setQuery('');
    setError('');
  };

  return (
    <Card title="Something else?">
      <label className="field-label" htmlFor={inputId}>
        Search all skills, or type your own
      </label>
      <div className="add-skill-row narrow">
        <input
          id={inputId}
          placeholder="e.g. Accessibility"
          autoComplete="off"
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
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}

      {query.trim() && (
        <div className="search-matches" aria-live="polite">
          {matches.length > 0 ? (
            <ul className="pick-chips">
              {matches.map((name) => (
                <li key={name}>
                  <SkillChip name={name} selected={selected.includes(name)} onToggle={onToggle} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">
              No skill in the list matches.{typedIsNew && !error && <> Press Enter or Add to add “{typed}” as your own skill.</>}
            </p>
          )}
        </div>
      )}

      {extraSelected.length > 0 && (
        <div className="selected-tags">
          {extraSelected.map((s) => (
            <span key={s} className="removable-tag">
              {s}
              <button type="button" aria-label={`Remove ${s}`} onClick={() => onToggle(s)}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <AllSkillsList
        skills={SKILL_CATALOG.filter((n) => !ownedNames.has(n.toLowerCase()))}
        selected={selected}
        onToggle={onToggle}
      />
    </Card>
  );
}
