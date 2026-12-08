import { useId } from 'react';
import { PRACTICES, SENIORITIES, LEVEL_LABELS, type SkillLevel } from '../data/types';
import { TODAY, HORIZON_END, addDays, toISO } from '../lib/dates';
import { DEFAULT_FILTERS, activeFilterCount, type Filters } from '../lib/filters';

interface Props {
  filters: Filters;
  skillOptions: string[];
  onChange: (next: Filters) => void;
}

export function FilterPanel({ filters, skillOptions, onChange }: Props) {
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
          <button className="link-button" onClick={() => onChange({ ...DEFAULT_FILTERS, q: filters.q, sort: filters.sort })}>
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
        <legend>Skills</legend>
        <select
          aria-label="Add a skill"
          value=""
          onChange={(e) => e.target.value && set({ skills: [...filters.skills, e.target.value] })}
        >
          <option value="">Add a skill…</option>
          {skillOptions
            .filter((s) => !filters.skills.includes(s))
            .map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
        </select>
        {filters.skills.length > 0 && (
          <div className="selected-tags">
            {filters.skills.map((s) => (
              <span key={s} className="removable-tag">
                {s}
                <button aria-label={`Remove ${s}`} onClick={() => set({ skills: filters.skills.filter((x) => x !== s) })}>
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        <label className="field-label" htmlFor={`${id}-level`}>
          Minimum level
        </label>
        <select
          id={`${id}-level`}
          value={filters.minLevel}
          disabled={filters.skills.length === 0}
          onChange={(e) => set({ minLevel: Number(e.target.value) })}
        >
          <option value={0}>Any level</option>
          {([2, 3, 4] as SkillLevel[]).map((l) => (
            <option key={l} value={l}>
              {LEVEL_LABELS[l]} ({l}){l < 4 ? ' or higher' : ''}
            </option>
          ))}
        </select>
        {filters.skills.length === 0 && <p className="hint">Pick a skill first.</p>}
      </fieldset>

      <fieldset className="filter-group">
        <legend>Availability</legend>
        <label className="field-label" htmlFor={`${id}-free`}>
          Free at least
        </label>
        <select id={`${id}-free`} value={filters.minFree} onChange={(e) => set({ minFree: Number(e.target.value) })}>
          <option value={0}>Any</option>
          <option value={20}>20%</option>
          <option value={50}>50%</option>
          <option value={80}>80%</option>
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
