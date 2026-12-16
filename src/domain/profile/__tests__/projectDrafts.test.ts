import { describe, expect, it } from 'vitest';
import { blankDraft, draftFromAi, isAlreadyListed, missingFields, toPastProject } from '../projectDrafts';

const ai = {
  name: ' Self-service portal ',
  client: 'Helio Energy',
  role: 'Service designer',
  start: '2026-02',
  end: '2026-05',
  summary: 'Ran discovery interviews.',
  skills: ['Research', 'research', ' Figma ', ''],
};

describe('draftFromAi', () => {
  it('tidies names and skills and keeps the month values for the form', () => {
    expect(draftFromAi(ai)).toEqual({ ...ai, name: 'Self-service portal', skills: ['Research', 'Figma'], ongoing: false });
  });

  it('marks ongoing work and leaves unknown months empty', () => {
    expect(draftFromAi({ ...ai, start: 'spring', end: 'present' })).toMatchObject({ start: '', end: '', ongoing: true });
  });
});

describe('missingFields', () => {
  it('lists what the person still has to fill in', () => {
    expect(missingFields({ ...draftFromAi(ai), name: ' ', start: '', end: '' }, '2026-12-16')).toEqual(['name', 'start', 'end']);
  });

  it('needs no end date for ongoing work', () => {
    expect(missingFields({ ...draftFromAi(ai), end: '', ongoing: true }, '2026-12-16')).toEqual([]);
  });

  it('flags an end before the start', () => {
    expect(missingFields({ ...draftFromAi(ai), start: '2026-06', end: '2026-01' }, '2026-12-16')).toEqual(['end']);
  });

  it('flags months that have not started yet', () => {
    expect(missingFields({ ...draftFromAi(ai), start: '2027-01', end: '2027-02' }, '2026-12-16')).toEqual(['start', 'end']);
    expect(missingFields({ ...draftFromAi(ai), start: '2027-01', end: '', ongoing: true }, '2026-12-16')).toEqual(['start']);
  });
});

describe('toPastProject', () => {
  it('runs from the first day of the start month to the last day of the end month', () => {
    expect(toPastProject(draftFromAi(ai), '2026-12-16')).toEqual({
      name: 'Self-service portal',
      client: 'Helio Energy',
      role: 'Service designer',
      start: '2026-02-01',
      end: '2026-05-31',
      summary: 'Ran discovery interviews.',
      skills: ['Research', 'Figma'],
    });
  });

  it('ends ongoing work today', () => {
    expect(toPastProject({ ...draftFromAi(ai), ongoing: true }, '2026-12-16').end).toBe('2026-12-16');
  });
});

describe('isAlreadyListed', () => {
  const existing = [{ name: 'Self-Service Portal', client: 'Helio Energy', role: '', start: '2026-02-01', end: '2026-05-31', summary: '' }];

  it('spots a project the profile already has, whatever the case', () => {
    expect(isAlreadyListed(draftFromAi(ai), existing)).toBe(true);
  });

  it('treats another name as a new project', () => {
    expect(isAlreadyListed({ ...draftFromAi(ai), name: 'Move-in service' }, existing)).toBe(false);
  });
});

describe('blankDraft', () => {
  it('starts empty, so the person fills in name and dates', () => {
    expect(missingFields(blankDraft(), '2026-12-16')).toEqual(['name', 'start', 'end']);
    expect(blankDraft().skills).toEqual([]);
  });
});
