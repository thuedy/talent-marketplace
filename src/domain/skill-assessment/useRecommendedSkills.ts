import { useMemo } from 'react';
import { useProfiles } from '../talent/ProfileStore';
import type { Consultant, Skill } from '../talent/types';
import { pickAiIdeas } from './skillAi';
import { recommendSkills, type SkillSuggestion } from './skillSuggestions';
import { useAiSkillIdeas } from './useAiSkillIdeas';

export interface Recommendations {
  recommendations: SkillSuggestion[];
  byAi: boolean;
}

/** AI recommendations when they're in, the built-in rules until then or if the AI can't answer. */
export function useRecommendedSkills(consultant: Consultant, skills: Skill[] = consultant.skills): Recommendations {
  const { consultants } = useProfiles();
  const aiIdeas = useAiSkillIdeas(consultant);
  return useMemo(() => {
    const fromAi = aiIdeas ? pickAiIdeas(aiIdeas, skills.map((s) => s.name)) : [];
    if (fromAi.length > 0) return { recommendations: fromAi, byAi: true };
    return { recommendations: recommendSkills({ ...consultant, skills }, consultants), byAi: false };
  }, [aiIdeas, consultant, skills, consultants]);
}
