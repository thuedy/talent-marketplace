import type { ProfileChanges } from '../talent/ProfileStore';
import type { Consultant, Skill, SkillLevel } from '../talent/types';

export const DEFAULT_NEW_SKILL_LEVEL: SkillLevel = 2;

export interface ProfileDraft {
  about: string;
  skills: Skill[];
  newSkill: string;
  newLevel: SkillLevel;
  skillError: string;
  growSkills: string[];
  newGrow: string;
  preferred: string;
  note: string;
}

export function draftFrom(consultant: Consultant | undefined): ProfileDraft {
  return {
    about: consultant?.about ?? '',
    skills: consultant?.skills ?? [],
    newSkill: '',
    newLevel: DEFAULT_NEW_SKILL_LEVEL,
    skillError: '',
    growSkills: consultant?.goals.skillsToGrow ?? [],
    newGrow: '',
    preferred: consultant?.goals.preferredNextProject ?? '',
    note: consultant?.goals.note ?? '',
  };
}

/** Uses the catalogue spelling if it matches, otherwise keeps what was typed. */
export function normaliseSkillName(name: string, catalog: readonly string[]): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  return catalog.find((s) => s.toLowerCase() === trimmed.toLowerCase()) ?? trimmed;
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function withNewSkill(draft: ProfileDraft, catalog: readonly string[]): ProfileDraft {
  const name = normaliseSkillName(draft.newSkill, catalog);
  if (!name) return { ...draft, skillError: 'Type or pick a skill name.' };
  if (draft.skills.some((s) => sameName(s.name, name))) {
    return { ...draft, skillError: `${name} is already in your skills. Change its level above instead.` };
  }
  return {
    ...draft,
    skills: [...draft.skills, { name, level: draft.newLevel }],
    newSkill: '',
    newLevel: DEFAULT_NEW_SKILL_LEVEL,
    skillError: '',
  };
}

export function withSkillAdded(draft: ProfileDraft, name: string, level: SkillLevel = DEFAULT_NEW_SKILL_LEVEL): ProfileDraft {
  if (draft.skills.some((s) => sameName(s.name, name))) return draft;
  return { ...draft, skills: [...draft.skills, { name, level }] };
}

export function withNewGrowSkill(draft: ProfileDraft, catalog: readonly string[]): ProfileDraft {
  const name = normaliseSkillName(draft.newGrow, catalog);
  const isNew = name && !draft.growSkills.some((s) => sameName(s, name));
  return { ...draft, growSkills: isNew ? [...draft.growSkills, name] : draft.growSkills, newGrow: '' };
}

export function withSkillLevel(draft: ProfileDraft, index: number, level: SkillLevel): ProfileDraft {
  return { ...draft, skills: draft.skills.map((s, i) => (i === index ? { ...s, level } : s)) };
}

export function withoutSkill(draft: ProfileDraft, index: number): ProfileDraft {
  return { ...draft, skills: draft.skills.filter((_, i) => i !== index) };
}

export function withoutGrowSkill(draft: ProfileDraft, name: string): ProfileDraft {
  return { ...draft, growSkills: draft.growSkills.filter((s) => s !== name) };
}

export function toProfileChanges(draft: ProfileDraft): Required<Pick<ProfileChanges, 'skills' | 'goals'>> & Pick<ProfileChanges, 'about'> {
  return {
    about: draft.about.trim() || undefined,
    skills: draft.skills,
    goals: {
      skillsToGrow: draft.growSkills,
      preferredNextProject: draft.preferred.trim(),
      note: draft.note.trim() || undefined,
    },
  };
}
