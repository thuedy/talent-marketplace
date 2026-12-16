import type { Skill, SkillLevel } from './types';

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function addSkillTo(skills: Skill[], name: string, level: SkillLevel): Skill[] {
  if (skills.some((s) => sameName(s.name, name))) return skills;
  return [...skills, { name, level }];
}

export function changeSkillLevel(skills: Skill[], name: string, level: SkillLevel): Skill[] {
  return skills.map((s) => (s.name === name ? { ...s, level } : s));
}

export function removeSkillFrom(skills: Skill[], name: string): Skill[] {
  return skills.filter((s) => s.name !== name);
}
