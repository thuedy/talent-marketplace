interface SkillChipProps {
  name: string;
  selected: boolean;
  onToggle: (name: string) => void;
}

export function SkillChip({ name, selected, onToggle }: SkillChipProps) {
  return (
    <button type="button" className={`pick-chip${selected ? ' on' : ''}`} aria-pressed={selected} onClick={() => onToggle(name)}>
      <span aria-hidden="true">{selected ? '✓' : '+'}</span>
      {name}
    </button>
  );
}
