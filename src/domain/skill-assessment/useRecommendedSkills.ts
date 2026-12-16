import { useMemo } from 'react';
import { useProfiles } from '../talent/ProfileStore';
import type { Consultant, Skill } from '../talent/types';
import { recommendSkills, type SkillSuggestion } from './skillSuggestions';

/** Recommendations for a person, against the skills they have now (which may be an unsaved draft). */
export function useRecommendedSkills(consultant: Consultant, skills: Skill[] = consultant.skills): SkillSuggestion[] {
  const { consultants } = useProfiles();
  return useMemo(() => recommendSkills({ ...consultant, skills }, consultants), [consultant, skills, consultants]);
}
