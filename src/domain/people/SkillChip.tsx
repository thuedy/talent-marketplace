import { useEffect, useId, useRef, useState } from 'react';
import { LEVEL_DESCRIPTIONS, LEVEL_LABELS, SKILL_LEVELS } from '../talent/skillLevels';
import type { SkillLevel } from '../talent/types';
import type { SkillFilter } from './filters';

/** "Working+", "Expert", or "" for any level. */
function levelShort(level: number): string {
  if (!level) return '';
  return level === 4 ? LEVEL_LABELS[4] : `${LEVEL_LABELS[level as SkillLevel]}+`;
}

interface SkillChipProps {
  skill: SkillFilter;
  onLevel: (level: number) => void;
  onRemove: () => void;
}

/** A selected skill. Click it to pick a minimum level in a small popover; × removes it. */
export function SkillChip({
  skill,
  onLevel,
  onRemove,
}: SkillChipProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    // Focus the current choice so arrow keys / Tab start from there.
    wrapRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = (level: number) => {
    onLevel(level);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onListKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus();
  };

  const short = levelShort(skill.minLevel);
  return (
    <span className={`removable-tag skill-chip${open ? ' open' : ''}`} ref={wrapRef}>
      <button
        ref={triggerRef}
        className="skill-chip-trigger"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        aria-label={`${skill.name}, ${short ? `minimum level ${short}` : 'any level'}. Change level`}
        onClick={() => setOpen(!open)}
      >
        {skill.name}
        {short && <span className="skill-chip-level"> · {short}</span>}
        <span className="skill-chip-caret" aria-hidden="true" />
      </button>
      <button aria-label={`Remove ${skill.name}`} onClick={onRemove}>
        ×
      </button>
      {open && (
        <div className="level-popover" id={popId} role="radiogroup" aria-label={`Minimum level for ${skill.name}`} onKeyDown={onListKey}>
          <p className="level-popover-title">Minimum level</p>
          {[0, ...SKILL_LEVELS].map((l) => (
            <button
              key={l}
              role="radio"
              aria-checked={skill.minLevel === l}
              className={skill.minLevel === l ? 'on' : ''}
              onClick={() => choose(l)}
            >
              <span className="level-popover-check" aria-hidden="true">
                {skill.minLevel === l ? '✓' : ''}
              </span>
              <span>
                <strong>{l ? `${l} ${levelShort(l)}` : 'Any level'}</strong>
                <span className="muted">{l ? LEVEL_DESCRIPTIONS[l as SkillLevel] : 'Has the skill at all'}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </span>
  );
}
