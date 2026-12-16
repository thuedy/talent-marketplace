import { describe, expect, it } from 'vitest';
import { TODAY, addDays, toISO } from '../../../shared/lib/dates';
import type { Consultant } from '../../talent/types';
import { DEFAULT_FILTERS, activeFilterCount, applyFilters, readFilters, writeFilters, type Filters } from '../filters';

const params = (query: string) => new URLSearchParams(query);
const inTwoWeeks = toISO(addDays(TODAY, 14));

function person(overrides: Partial<Consultant>): Consultant {
  return {
    id: 'not-in-mock-data',
    name: 'Test Person',
    role: 'Designer',
    seniority: 'Mid',
    practice: 'Design',
    location: 'Helsinki',
    languages: ['English'],
    skills: [],
    goals: { skillsToGrow: [], preferredNextProject: '' },
    pastProjects: [],
    lastUpdated: toISO(TODAY),
    ...overrides,
  };
}

describe('readFilters', () => {
  it('gives the defaults for an empty URL', () => {
    expect(readFilters(params(''))).toEqual(DEFAULT_FILTERS);
  });

  it('reads per-skill levels, with no number meaning any level', () => {
    expect(readFilters(params('skills=Figma:3,React')).skills).toEqual([
      { name: 'Figma', minLevel: 3 },
      { name: 'React', minLevel: 0 },
    ]);
  });

  it('applies the old shared level param only to skills without their own level', () => {
    expect(readFilters(params('skills=Figma:1,React&level=3')).skills).toEqual([
      { name: 'Figma', minLevel: 1 },
      { name: 'React', minLevel: 3 },
    ]);
  });

  it('ignores values it does not know', () => {
    const f = readFilters(params('practice=Sales&seniority=Senior,Lead&sort=random&view=map'));
    expect(f).toMatchObject({ practice: '', seniority: ['Senior'], sort: 'available', view: 'cards' });
  });

  it('never starts the availability search in the past or from a malformed date', () => {
    expect(readFilters(params('from=2000-01-01')).from).toBe(DEFAULT_FILTERS.from);
    expect(readFilters(params('from=next-week')).from).toBe(DEFAULT_FILTERS.from);
    expect(readFilters(params(`from=${inTwoWeeks}`)).from).toBe(inTwoWeeks);
  });
});

describe('writeFilters', () => {
  it('leaves defaults out of the URL', () => {
    expect(writeFilters(DEFAULT_FILTERS).toString()).toBe('');
  });

  it('round-trips every filter through the URL', () => {
    const filters: Filters = {
      q: 'service',
      practice: 'Design',
      seniority: ['Mid', 'Senior'],
      skills: [
        { name: 'Figma', minLevel: 3 },
        { name: 'Research', minLevel: 0 },
      ],
      locations: ['Helsinki', 'Berlin'],
      languages: ['Finnish'],
      minFree: 50,
      from: inTwoWeeks,
      sort: 'name',
      view: 'timeline',
    };
    expect(readFilters(writeFilters(filters))).toEqual(filters);
  });
});

describe('activeFilterCount', () => {
  it('counts each chosen value, not the search text, sort or view', () => {
    const f: Filters = { ...DEFAULT_FILTERS, q: 'x', practice: 'Data', seniority: ['Mid', 'Senior'], minFree: 20, sort: 'name', view: 'timeline' };
    expect(activeFilterCount(f)).toBe(4);
  });
});

describe('applyFilters', () => {
  const ada = person({ id: 'ada', name: 'Ada', skills: [{ name: 'Figma', level: 3 }], languages: ['English', 'Finnish'] });
  const bo = person({ id: 'bo', name: 'Bo', practice: 'Data', location: 'Berlin', skills: [{ name: 'Figma', level: 1 }] });
  const people = [bo, ada];
  const names = (f: Partial<Filters>) => applyFilters(people, { ...DEFAULT_FILTERS, sort: 'name', ...f }).map((c) => c.name);

  it('matches every search word anywhere in the profile', () => {
    expect(names({ q: 'figma berlin' })).toEqual(['Bo']);
  });

  it('needs each selected skill at its own minimum level', () => {
    expect(names({ skills: [{ name: 'Figma', minLevel: 2 }] })).toEqual(['Ada']);
    expect(names({ skills: [{ name: 'Figma', minLevel: 0 }] })).toEqual(['Ada', 'Bo']);
  });

  it('needs every selected language but any one of the locations', () => {
    expect(names({ languages: ['English', 'Finnish'] })).toEqual(['Ada']);
    expect(names({ locations: ['Helsinki', 'Berlin'] })).toEqual(['Ada', 'Bo']);
  });

  it('sorts by name when asked', () => {
    expect(names({})).toEqual(['Ada', 'Bo']);
  });
});
