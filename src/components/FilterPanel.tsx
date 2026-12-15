import { useEffect, useId, useRef, useState } from 'react';
import { LEVEL_DESCRIPTIONS, LEVEL_LABELS, PRACTICES, SENIORITIES, type SkillLevel } from '../data/types';
import { TODAY, HORIZON_END, addDays, toISO } from '../lib/dates';
import { DEFAULT_FILTERS, activeFilterCount, type Filters, type SkillFilter } from '../lib/filters';

interface Props {
  filters: Filters;
  skillOptions: string[];
  locationOptions: string[];
  languageOptions: string[];
  onChange: (next: Filters) => void;
}

/** A pick list that adds values as removable tags (used for skills and languages). */
function TagPicker({
  label,
  placeholder,
  options,
  selected,
  onChange,
}: {
  label: string;
  placeholder: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <>
      <select aria-label={label} value="" onChange={(e) => e.target.value && onChange([...selected, e.target.value])}>
        <option value="">{placeholder}</option>
        {options
          .filter((o) => !selected.includes(o))
          .map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
      </select>
      {selected.length > 0 && (
        <div className="selected-tags">
          {selected.map((s) => (
            <span key={s} className="removable-tag">
              {s}
              <button aria-label={`Remove ${s}`} onClick={() => onChange(selected.filter((x) => x !== s))}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </>
  );
}

const LEVELS: SkillLevel[] = [1, 2, 3, 4];

/** "Working+", "Expert", or "" for any level. */
function levelShort(level: number): string {
  if (!level) return '';
  return level === 4 ? LEVEL_LABELS[4] : `${LEVEL_LABELS[level as SkillLevel]}+`;
}

/** A selected skill. Click it to pick a minimum level in a small popover; × removes it. */
function SkillChip({
  skill,
  onLevel,
  onRemove,
}: {
  skill: SkillFilter;
  onLevel: (level: number) => void;
  onRemove: () => void;
}) {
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
          {[0, ...LEVELS].map((l) => (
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

const FREE_SHARES = [20, 50, 80];

/** Links can carry other values (e.g. 60%), so the current one is always in the list. */
function freeShareOptions(current: number): number[] {
  const isExtra = current > 0 && current < 100 && !FREE_SHARES.includes(current);
  return isExtra ? [...FREE_SHARES, current].sort((a, b) => a - b) : FREE_SHARES;
}

export function FilterPanel({ filters, skillOptions, locationOptions, languageOptions, onChange }: Props) {
  const id = useId();
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  const count = activeFilterCount(filters);

  const toggleSeniority = (s: (typeof SENIORITIES)[number]) =>
    set({
      seniority: filters.seniority.includes(s) ? filters.seniority.filter((x) => x !== s) : [...filters.seniority, s],
    });

  return (
    <aside className="filters" aria-label="Filters">
      <div className="filters-head">
        <h2>Filters</h2>
        {count > 0 && (
          <button className="link-button" onClick={() => onChange({ ...DEFAULT_FILTERS, q: filters.q, sort: filters.sort, view: filters.view })}>
            Clear all
          </button>
        )}
      </div>

      <fieldset className="filter-group">
        <legend>Practice</legend>
        <div className="segmented">
          <button className={!filters.practice ? 'on' : ''} onClick={() => set({ practice: '' })}>
            All
          </button>
          {PRACTICES.map((p) => (
            <button key={p} className={filters.practice === p ? 'on' : ''} onClick={() => set({ practice: p })}>
              {p}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="filter-group">
        <legend>Seniority</legend>
        <div className="checks">
          {SENIORITIES.map((s) => (
            <label key={s} className="check">
              <input type="checkbox" checked={filters.seniority.includes(s)} onChange={() => toggleSeniority(s)} />
              {s}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="filter-group">
        <legend>Location</legend>
        <div className="checks checks-grid">
          {locationOptions.map((loc) => (
            <label key={loc} className="check">
              <input
                type="checkbox"
                checked={filters.locations.includes(loc)}
                onChange={() =>
                  set({
                    locations: filters.locations.includes(loc)
                      ? filters.locations.filter((x) => x !== loc)
                      : [...filters.locations, loc],
                  })
                }
              />
              {loc}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="filter-group">
        <legend>Languages</legend>
        <TagPicker
          label="Add a language"
          placeholder="Add a language…"
          options={languageOptions}
          selected={filters.languages}
          onChange={(languages) => set({ languages })}
        />
        {filters.languages.length > 1 && <p className="hint">Shows people who speak all of these.</p>}
      </fieldset>

      <fieldset className="filter-group">
        <legend>Skills</legend>
        <select
          aria-label="Add a skill"
          value=""
          onChange={(e) => e.target.value && set({ skills: [...filters.skills, { name: e.target.value, minLevel: 0 }] })}
        >
          <option value="">Add a skill…</option>
          {skillOptions
            .filter((o) => !filters.skills.some((s) => s.name === o))
            .map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
        </select>
        {filters.skills.length > 0 && (
          <div className="selected-tags">
            {filters.skills.map((sk) => (
              <SkillChip
                key={sk.name}
                skill={sk}
                onLevel={(minLevel) => set({ skills: filters.skills.map((x) => (x.name === sk.name ? { ...x, minLevel } : x)) })}
                onRemove={() => set({ skills: filters.skills.filter((x) => x.name !== sk.name) })}
              />
            ))}
          </div>
        )}
        {filters.skills.length > 0 && <p className="hint">Click a skill to set its minimum level.</p>}
      </fieldset>

      <fieldset className="filter-group">
        <legend>Availability</legend>
        <label className="field-label" htmlFor={`${id}-free`}>
          Free at least
        </label>
        <select id={`${id}-free`} value={filters.minFree} onChange={(e) => set({ minFree: Number(e.target.value) })}>
          <option value={0}>Any</option>
          {freeShareOptions(filters.minFree).map((pct) => (
            <option key={pct} value={pct}>
              {pct}%
            </option>
          ))}
          <option value={100}>100% (full time)</option>
        </select>
        <label className="field-label" htmlFor={`${id}-from`}>
          From
        </label>
        <input
          id={`${id}-from`}
          type="date"
          value={filters.from}
          min={toISO(TODAY)}
          max={toISO(addDays(HORIZON_END, -28))}
          onChange={(e) => e.target.value && set({ from: e.target.value })}
        />
        <p className="hint">For at least 4 weeks from that date. Tentative bookings count as booked; short holidays don't.</p>
      </fieldset>
    </aside>
  );
}
