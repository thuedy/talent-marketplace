interface SkillRowActionsProps {
  skill: string;
  onReassess: () => void;
  onRemove: () => void;
}

export function SkillRowActions({ skill, onReassess, onRemove }: SkillRowActionsProps) {
  return (
    <span className="skill-row-icons">
      <button
        type="button"
        className="icon-button"
        title="Reassess level"
        aria-label={`Reassess ${skill}`}
        aria-haspopup="dialog"
        onClick={onReassess}
      >
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M13.5 8a5.5 5.5 0 1 1-1.7-3.98" />
          <path d="M13.5 2.5v3h-3" />
        </svg>
      </button>
      <button
        type="button"
        className="icon-button icon-button-danger"
        title="Remove skill"
        aria-label={`Remove ${skill}`}
        aria-haspopup="dialog"
        onClick={onRemove}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M3 3l8 8M11 3l-8 8" />
        </svg>
      </button>
    </span>
  );
}
