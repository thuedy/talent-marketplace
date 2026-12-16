import { useId } from 'react';
import { PRACTICES, SENIORITIES } from '../talent/practices';
import { TODAY, HORIZON_END, addDays, toISO } from '../../shared/lib/dates';
import { DEFAULT_FILTERS, activeFilterCount, type Filters } from './filters';
import { TagPicker } from './TagPicker';
import { SkillChip } from './SkillChip';

interface FilterPanelProps {
  filters: Filters;
  skillOptions: string[];
  locationOptions: string[];
  languageOptions: string[];
  onChange: (next: Filters) => void;
}

const FREE_SHARES = [20, 50, 80];

/** Links can carry other values (e.g. 60%), so the current one is always in the list. */
function freeShareOptions(current: number): number[] {
  const isExtra = current > 0 && current < 100 && !FREE_SHARES.includes(current);
  return isExtra ? [...FREE_SHARES, current].sort((a, b) => a - b) : FREE_SHARES;
}

export function FilterPanel({ filters, skillOptions, locationOptions, languageOptions, onChange }: FilterPanelProps) {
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
