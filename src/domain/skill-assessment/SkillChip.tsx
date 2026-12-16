interface SkillChipProps {
  name: string;
  /** Leave out for a one-off "add" button; give it to make the chip a toggle. */
  selected?: boolean;
  onPick: (name: string) => void;
}

export function SkillChip({ name, selected, onPick }: SkillChipProps) {
  const isToggle = selected !== undefined;
  return (
    <button
      type="button"
      className={`pick-chip${selected ? ' on' : ''}`}
      aria-pressed={isToggle ? selected : undefined}
      aria-label={isToggle ? undefined : `Add ${name}`}
      onClick={() => onPick(name)}
    >
      <span aria-hidden="true">{selected ? '✓' : '+'}</span>
      {name}
    </button>
  );
}
