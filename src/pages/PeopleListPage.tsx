import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FilterPanel } from '../components/FilterPanel';
import { PeopleTimeline } from '../components/PeopleTimeline';
import { PersonCard } from '../components/PersonCard';
import { EmptyState } from '../components/ui';
import { formatShort, TODAY, toISO } from '../lib/dates';
import { DEFAULT_FILTERS, applyFilters, readFilters, writeFilters, type Filters } from '../lib/filters';
import { useProfiles } from '../store/ProfileStore';

export function PeopleListPage() {
  const { consultants } = useProfiles();
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);

  const setFilters = (next: Filters) => setParams(writeFilters(next), { replace: true });

  const skillOptions = useMemo(
    () => Array.from(new Set(consultants.flatMap((c) => c.skills.map((s) => s.name)))).sort((a, b) => a.localeCompare(b)),
    [consultants],
  );
  const locationOptions = useMemo(
    () => Array.from(new Set(consultants.map((c) => c.location))).sort((a, b) => a.localeCompare(b)),
    [consultants],
  );
  const languageOptions = useMemo(
    () => Array.from(new Set(consultants.flatMap((c) => c.languages))).sort((a, b) => a.localeCompare(b)),
    [consultants],
  );
  const results = useMemo(() => applyFilters(consultants, filters), [consultants, filters]);
  const skillNames = filters.skills.map((s) => s.name);

  const fromLabel = filters.from === toISO(TODAY) ? 'today' : formatShort(filters.from);

  return (
    <div className="page people-page">
      <div className="page-head">
        <div>
          <h1>People</h1>
          <p className="muted">Find consultants by skill and availability.</p>
        </div>
      </div>

      <div className="people-layout">
        <FilterPanel
          filters={filters}
          skillOptions={skillOptions}
          locationOptions={locationOptions}
          languageOptions={languageOptions}
          onChange={setFilters}
        />

        <section className="results" aria-label="Results">
          <div className="search-row">
            <input
              type="search"
              className="search"
              placeholder="Search by name, role, skill or location, e.g. senior designer"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              aria-label="Search people"
            />
          </div>

          <div className="results-bar">
            <p>
              <strong>{results.length}</strong> {results.length === 1 ? 'person' : 'people'}
              {filters.minFree > 0 && (
                <span className="muted">
                  {' '}
                  · at least {filters.minFree}% free from {fromLabel}
                </span>
              )}
            </p>
            <div className="results-controls">
              <div className="view-toggle" role="group" aria-label="View">
                {(['cards', 'timeline'] as const).map((v) => (
                  <button
                    key={v}
                    className={filters.view === v ? 'on' : ''}
                    aria-pressed={filters.view === v}
                    onClick={() => setFilters({ ...filters, view: v })}
                  >
                    {v === 'cards' ? 'Cards' : 'Timeline'}
                  </button>
                ))}
              </div>
            <label className="sort">
              Sort by
              <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value as Filters['sort'] })}>
                <option value="available">Most available first</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </label>
            </div>
          </div>

          {results.length > 0 && filters.view === 'timeline' ? (
            <PeopleTimeline
              consultants={results}
              highlightSkills={skillNames}
              from={filters.from}
              showWindow={filters.minFree > 0 || filters.from !== toISO(TODAY)}
            />
          ) : results.length > 0 ? (
            <div className="card-grid">
              {results.map((c) => (
                <PersonCard key={c.id} consultant={c} highlightSkills={skillNames} />
              ))}
            </div>
          ) : (
            <EmptyState title="No one matches these filters.">
              <p className="muted">Try fewer filters, a lower availability or a later start date.</p>
              <button className="btn" onClick={() => setFilters({ ...DEFAULT_FILTERS, view: filters.view })}>
                Clear search and filters
              </button>
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}
