import { describe, expect, it } from 'vitest';
import { addSkillTo, changeSkillLevel, removeSkillFrom } from '../skillList';
import type { Skill } from '../types';

const skills: Skill[] = [
  { name: 'Figma', level: 3 },
  { name: 'Research', level: 2 },
];

describe('skill list changes', () => {
  it('adds a skill at a level', () => {
    expect(addSkillTo(skills, 'Accessibility', 2)).toEqual([...skills, { name: 'Accessibility', level: 2 }]);
  });

  it('does not add a skill twice, whatever the case', () => {
    expect(addSkillTo(skills, 'figma', 1)).toBe(skills);
  });

  it('changes only the named skill', () => {
    expect(changeSkillLevel(skills, 'Research', 4)).toEqual([
      { name: 'Figma', level: 3 },
      { name: 'Research', level: 4 },
    ]);
  });

  it('removes the named skill', () => {
    expect(removeSkillFrom(skills, 'Figma')).toEqual([{ name: 'Research', level: 2 }]);
  });

  it('never changes the list it was given', () => {
    const copy = structuredClone(skills);
    changeSkillLevel(skills, 'Figma', 1);
    removeSkillFrom(skills, 'Figma');
    expect(skills).toEqual(copy);
  });
});
