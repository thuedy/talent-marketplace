import { useProfiles } from '../talent/ProfileStore';
import { addSkillTo, changeSkillLevel, removeSkillFrom } from '../talent/skillList';
import type { Consultant, Skill, SkillLevel } from '../talent/types';

export interface ProfileSkillActions {
  add: (name: string, level: SkillLevel) => void;
  setLevel: (name: string, level: SkillLevel) => void;
  remove: (name: string) => void;
}

/** Skill changes made on the profile page itself, saved straight away. */
export function useProfileSkills(consultant: Consultant): ProfileSkillActions {
  const { updateConsultant } = useProfiles();
  const save = (skills: Skill[]) => updateConsultant(consultant.id, { about: consultant.about, goals: consultant.goals, skills });
  return {
    add: (name, level) => save(addSkillTo(consultant.skills, name, level)),
    setLevel: (name, level) => save(changeSkillLevel(consultant.skills, name, level)),
    remove: (name) => save(removeSkillFrom(consultant.skills, name)),
  };
}
