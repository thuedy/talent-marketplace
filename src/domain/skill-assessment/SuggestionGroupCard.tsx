import type { ReactNode } from 'react';
import { Card } from '../../shared/components/Card';
import type { SkillSuggestion } from './skillSuggestions';

interface SuggestionGroupCardProps {
  title: string;
  description: string;
  skills: SkillSuggestion[];
  selected: string[];
  onToggle: (name: string) => void;
  aside?: ReactNode;
}

export function SuggestionGroupCard({ title, description, skills, selected, onToggle, aside }: SuggestionGroupCardProps) {
  return (
    <Card title={title} aside={aside} className="suggestion-group">
      <p className="muted small suggestion-desc">{description}</p>
      <ul className="suggestion-grid">
        {skills.map((s) => {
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
  );
}
