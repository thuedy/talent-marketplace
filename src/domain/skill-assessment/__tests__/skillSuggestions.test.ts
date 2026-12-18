import { describe, expect, it } from 'vitest';
import type { Consultant, Skill } from '../../talent/types';
import { projectsWithSkill, recommendSkills, suggestSkills } from '../skillSuggestions';

function person(id: string, skills: string[], extra: Partial<Consultant> = {}): Consultant {
  return {
    id,
    name: id,
    role: 'Designer',
    seniority: 'Mid',
    practice: 'Design',
    location: 'Helsinki',
    languages: ['English'],
    skills: skills.map((name): Skill => ({ name, level: 3 })),
    goals: { skillsToGrow: [], preferredNextProject: '' },
    pastProjects: [],
    lastUpdated: '2026-12-01',
    ...extra,
  };
}

const project = (name: string, skills: string[]) => ({ name, client: 'C', role: 'R', start: '2025-01-01', end: '2025-06-01', summary: '', skills });

const me = person('me', ['Figma'], {
  goals: { skillsToGrow: ['Research', 'Workshops'], preferredNextProject: '' },
  pastProjects: [project('Portal', ['Figma', 'Research', 'Accessibility'])],
});
const everyone = [
  me,
  person('a', ['Figma', 'Prototyping', 'Service design']),
  person('b', ['Figma', 'Prototyping', 'Copywriting']),
  person('c', ['SQL', 'Prototyping'], { practice: 'Data' }),
];
const groups = suggestSkills(me, everyone);
const names = (id: string) => groups.find((g) => g.id === id)?.skills.map((s) => s.name) ?? [];

describe('suggestSkills', () => {
  it('suggests skills tagged on past projects but missing from the profile', () => {
    expect(names('projects')).toEqual(['Research', 'Accessibility']);
    expect(groups[0].skills[0].reason).toBe('Used on Portal');
  });

  it('shows each skill in one group only and never one the person already has', () => {
    expect(names('goals')).toEqual(['Workshops']);
    const all = groups.flatMap((g) => g.skills.map((s) => s.name));
    expect(new Set(all).size).toBe(all.length);
    expect(all).not.toContain('Figma');
  });

  it('suggests skills at least two people in the same practice list', () => {
    expect(names('practice')).toEqual(['Prototyping']);
  });

  it('suggests skills people with the same strong skills also list', () => {
    expect(names('related')).toEqual(['Copywriting', 'Service design']);
  });

  it('leaves a skill that does not fit in a full group free for a later group', () => {
    const projectSkills = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'];
    const busy = person('busy', [], {
      goals: { skillsToGrow: ['S7'], preferredNextProject: '' },
      pastProjects: [project('Big', projectSkills)],
    });
    const result = suggestSkills(busy, [busy], 6);
    expect(result.find((g) => g.id === 'projects')?.skills.map((s) => s.name)).toEqual(projectSkills.slice(0, 6));
    expect(result.find((g) => g.id === 'goals')?.skills.map((s) => s.name)).toEqual(['S7']);
  });

  it('leaves a common practice skill beyond the limit free for related skills', () => {
    const common = ['C1', 'C2', 'C3'];
    const peers = [person('p1', ['Figma', ...common]), person('p2', ['Figma', ...common])];
    const result = suggestSkills(me, [me, ...peers], 2);
    expect(result.find((g) => g.id === 'practice')?.skills.map((s) => s.name)).toEqual(['C1', 'C2']);
    expect(result.find((g) => g.id === 'related')?.skills.map((s) => s.name)).toContain('C3');
  });

  it('leaves out empty groups', () => {
    const loner = person('loner', [], { practice: 'Data' });
    expect(suggestSkills(loner, [loner])).toEqual([]);
  });
});

describe('projectsWithSkill', () => {
  it('finds past projects tagged with the skill, ignoring case', () => {
    expect(projectsWithSkill(me, 'accessibility').map((p) => p.name)).toEqual(['Portal']);
  });
});

describe('recommendSkills', () => {
  it('takes one from each source in turn, so the short list is varied', () => {
    expect(recommendSkills(me, everyone, 4).map((s) => s.name)).toEqual(['Research', 'Workshops', 'Prototyping', 'Copywriting']);
  });

  it('fills up from the remaining suggestions when a source runs out', () => {
    expect(recommendSkills(me, everyone, 6).map((s) => s.name)).toEqual([
      'Research',
      'Workshops',
      'Prototyping',
      'Copywriting',
      'Accessibility',
      'Service design',
    ]);
  });
});
