import type { Consultant, Practice, Seniority } from '../talent/types';
import { PRACTICES, SENIORITIES } from '../talent/practices';
import { compareAvailability, matchesAvailability } from '../availability/availability';
import { TODAY, dayOffset, toISO } from '../../shared/lib/dates';

export type SortOrder = 'available' | 'name';
export type ViewMode = 'cards' | 'timeline';

/** A selected skill and the lowest level that counts (0 = any level). */
export interface SkillFilter {
  name: string;
  minLevel: number;
}

export interface Filters {
  q: string;
  practice: Practice | '';
  seniority: Seniority[];
  skills: SkillFilter[]; // must meet every one, each at its own level
  locations: string[]; // any of these
  languages: string[]; // speaks all of these
  minFree: number; // 0 = any
  from: string; // ISO date
  sort: SortOrder;
  view: ViewMode; // not a filter, but kept in the URL the same way
}

const TODAY_ISO = toISO(TODAY);

export const DEFAULT_FILTERS: Filters = {
  q: '',
  practice: '',
  seniority: [],
  skills: [],
  locations: [],
  languages: [],
  minFree: 0,
  from: TODAY_ISO,
  sort: 'available',
  view: 'cards',
};

function list(v: string | null): string[] {
  return v ? v.split(',').filter(Boolean) : [];
}

/**
 * Skills in the URL: "Figma:3,React" (no number = any level).
 * Older links used one "level" param for all skills; it still applies where a skill has no level of its own.
 */
function readSkills(v: string | null, legacyLevel: number): SkillFilter[] {
  return list(v).map((item) => {
    const m = /^(.*):([0-4])$/.exec(item);
    return m ? { name: m[1], minLevel: Number(m[2]) } : { name: item, minLevel: legacyLevel };
  });
}

function writeSkills(skills: SkillFilter[]): string {
  return skills.map((s) => (s.minLevel ? `${s.name}:${s.minLevel}` : s.name)).join(',');
}

export function readFilters(p: URLSearchParams): Filters {
  const practice = p.get('practice') as Practice | null;
  const from = p.get('from');
  return {
    q: p.get('q') ?? '',
    practice: practice && PRACTICES.includes(practice) ? practice : '',
    seniority: list(p.get('seniority')).filter((x): x is Seniority => SENIORITIES.includes(x as Seniority)),
    skills: readSkills(p.get('skills'), Math.min(4, Math.max(0, Number(p.get('level')) || 0))),
    locations: list(p.get('loc')),
    languages: list(p.get('lang')),
    minFree: Number(p.get('free')) || 0,
    from: from && /^\d{4}-\d{2}-\d{2}$/.test(from) && from >= TODAY_ISO ? from : TODAY_ISO,
    sort: p.get('sort') === 'name' ? 'name' : 'available',
    view: p.get('view') === 'timeline' ? 'timeline' : 'cards',
  };
}

export function writeFilters(f: Filters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  if (f.practice) p.set('practice', f.practice);
  if (f.seniority.length) p.set('seniority', f.seniority.join(','));
  if (f.skills.length) p.set('skills', writeSkills(f.skills));
  if (f.locations.length) p.set('loc', f.locations.join(','));
  if (f.languages.length) p.set('lang', f.languages.join(','));
  if (f.minFree) p.set('free', String(f.minFree));
  if (f.from !== TODAY_ISO) p.set('from', f.from);
  if (f.sort !== 'available') p.set('sort', f.sort);
  if (f.view !== 'cards') p.set('view', f.view);
  return p;
}

export function activeFilterCount(f: Filters): number {
  return (
    (f.practice ? 1 : 0) +
    f.seniority.length +
    f.skills.length +
    f.locations.length +
    f.languages.length +
    (f.minFree ? 1 : 0) +
    (f.from !== TODAY_ISO ? 1 : 0)
  );
}

function matchesSearch(c: Consultant, q: string): boolean {
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const haystack = [c.name, c.role, c.seniority, c.practice, c.location, ...c.languages, ...c.skills.map((s) => s.name)]
    .join(' ')
    .toLowerCase();
  return tokens.every((t) => haystack.includes(t));
}

export function applyFilters(consultants: Consultant[], f: Filters): Consultant[] {
  const fromDay = dayOffset(f.from);
  const result = consultants.filter((c) => {
    if (!matchesSearch(c, f.q)) return false;
    if (f.practice && c.practice !== f.practice) return false;
    if (f.seniority.length && !f.seniority.includes(c.seniority)) return false;
    if (f.locations.length && !f.locations.includes(c.location)) return false;
    if (!f.languages.every((l) => c.languages.includes(l))) return false;
    for (const want of f.skills) {
      const skill = c.skills.find((s) => s.name === want.name);
      if (!skill || skill.level < Math.max(1, want.minLevel)) return false;
    }
    if (!matchesAvailability(c.id, f.minFree, fromDay)) return false;
    return true;
  });

  return result.sort((x, y) => {
    if (f.sort === 'available') {
      const diff = compareAvailability(x.id, y.id, fromDay);
      if (diff !== 0) return diff;
    }
    return x.name.localeCompare(y.name);
  });
}
