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
  it('tags each suggestion with where it comes from', () => {
    const tags = Object.fromEntries(groups.flatMap((g) => g.skills.map((s) => [s.name, s.tag])));
    expect(tags).toMatchObject({
      Research: 'Project history',
      Workshops: 'Your goals',
      Prototyping: 'Common in Design',
      Copywriting: 'Goes with Figma',
    });
  });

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
