import { SkillChip } from './SkillChip';

interface AllSkillsListProps {
  skills: string[];
  selected: string[];
  onToggle: (name: string) => void;
}

export function AllSkillsList({ skills, selected, onToggle }: AllSkillsListProps) {
  return (
    <details className="all-skills">
      <summary>Browse all skills ({skills.length})</summary>
      <ul className="pick-chips">
        {skills.map((name) => (
          <li key={name}>
            <SkillChip name={name} selected={selected.includes(name)} onToggle={onToggle} />
          </li>
        ))}
      </ul>
    </details>
  );
}
