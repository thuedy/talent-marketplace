import { describe, expect, it } from 'vitest';
import { consultants } from '../../talent/mock';
import {
  draftFrom,
  normaliseSkillName,
  toProfileChanges,
  withNewGrowSkill,
  withNewSkill,
  withSkillAdded,
  withSkillLevel,
  withoutSkill,
} from '../profileDraft';

const CATALOG = ['Service design', 'Accessibility'];
const empty = draftFrom(undefined);

describe('normaliseSkillName', () => {
  it('uses the catalogue spelling for a case-insensitive match', () => {
    expect(normaliseSkillName('  service   DESIGN ', CATALOG)).toBe('Service design');
  });

  it('keeps an unknown skill as typed, with spaces tidied', () => {
    expect(normaliseSkillName(' Rust  async ', CATALOG)).toBe('Rust async');
  });
});

describe('withNewSkill', () => {
  it('adds the skill at the chosen level and resets the inputs', () => {
    const draft = withNewSkill({ ...empty, newSkill: 'accessibility', newLevel: 4 }, CATALOG);
    expect(draft.skills).toEqual([{ name: 'Accessibility', level: 4 }]);
    expect(draft).toMatchObject({ newSkill: '', newLevel: 2, skillError: '' });
  });

  it('asks for a name when the input is blank', () => {
    expect(withNewSkill({ ...empty, newSkill: '   ' }, CATALOG).skillError).toBe('Type or pick a skill name.');
  });

  it('rejects a skill the person already has, whatever the case', () => {
    const draft = { ...empty, skills: [{ name: 'Accessibility', level: 2 as const }], newSkill: 'ACCESSIBILITY' };
    const next = withNewSkill(draft, CATALOG);
    expect(next.skills).toHaveLength(1);
    expect(next.skillError).toMatch(/already in your skills/);
  });
});

describe('withNewGrowSkill', () => {
  it('adds a new skill to grow and clears the input', () => {
    const draft = withNewGrowSkill({ ...empty, newGrow: 'service design' }, CATALOG);
    expect(draft).toMatchObject({ growSkills: ['Service design'], newGrow: '' });
  });

  it('ignores a duplicate but still clears the input', () => {
    const draft = withNewGrowSkill({ ...empty, growSkills: ['Service design'], newGrow: 'Service Design' }, CATALOG);
    expect(draft).toMatchObject({ growSkills: ['Service design'], newGrow: '' });
  });
});

describe('editing existing skills', () => {
  const draft = { ...empty, skills: [{ name: 'A', level: 1 as const }, { name: 'B', level: 2 as const }] };

  it('changes one skill level without touching the others', () => {
    expect(withSkillLevel(draft, 1, 4).skills).toEqual([{ name: 'A', level: 1 }, { name: 'B', level: 4 }]);
  });

  it('removes a skill by position', () => {
    expect(withoutSkill(draft, 0).skills).toEqual([{ name: 'B', level: 2 }]);
  });
});

describe('toProfileChanges', () => {
  it('trims text and drops empty optional fields', () => {
    const changes = toProfileChanges({ ...empty, about: '  ', preferred: ' Health ', note: '' });
    expect(changes.about).toBeUndefined();
    expect(changes.goals).toEqual({ skillsToGrow: [], preferredNextProject: 'Health', note: undefined });
  });

  it('round-trips an existing profile unchanged', () => {
    const person = consultants[0];
    const changes = toProfileChanges(draftFrom(person));
    expect(changes.skills).toEqual(person.skills);
    expect(changes.goals.skillsToGrow).toEqual(person.goals.skillsToGrow);
  });
});

describe('withSkillAdded', () => {
  it('adds a recommended skill at the starting level, ready to be assessed', () => {
    expect(withSkillAdded(empty, 'Accessibility').skills).toEqual([{ name: 'Accessibility', level: 2 }]);
  });

  it('adds it at the level confirmed in the skill check', () => {
    expect(withSkillAdded(empty, 'Accessibility', 4).skills).toEqual([{ name: 'Accessibility', level: 4 }]);
  });

  it('leaves the draft alone when the skill is already there', () => {
    const draft = { ...empty, skills: [{ name: 'Accessibility', level: 4 as const }] };
    expect(withSkillAdded(draft, 'accessibility')).toBe(draft);
  });
});
