import { LEVEL_LABELS } from '../talent/skillLevels';
import type { Consultant } from '../talent/types';
import { AI_CHOICES, type SkillIdeasAnswer, type SkillLevelAnswer } from './skillAiContract';
import { QUESTIONS, type Answers } from './skillAssessment';
import type { SkillSuggestion } from './skillSuggestions';

const MAX_IDEAS = 6;
const MAX_NAME_LENGTH = 60;

/** The model picks words; the questions' own options decide the values, so the usual rules set the level. */
export function answersFromAi(answer: SkillLevelAnswer): Answers {
  return Object.fromEntries(
    QUESTIONS.flatMap(({ key, options }) => {
      const index = (AI_CHOICES[key] as readonly string[]).indexOf(answer[key]);
      const option = options[index];
      return option ? [[key, option.value]] : [];
    }),
  );
}

export function pickAiIdeas(ideas: SkillIdeasAnswer['skills'], owned: string[], max = MAX_IDEAS): SkillSuggestion[] {
  const taken = new Set(owned.map((s) => s.trim().toLowerCase()));
  return ideas.flatMap(({ name, reason }) => {
    const tidy = name.trim();
    if (!tidy || tidy.length > MAX_NAME_LENGTH || taken.has(tidy.toLowerCase())) return [];
    taken.add(tidy.toLowerCase());
    return [{ name: tidy, reason: reason.trim() }];
  }).slice(0, max);
}

/** What the model needs to suggest skills: work, skills and goals, without name, location or bookings. */
export function describeProfileForAi(c: Consultant): string {
  return JSON.stringify({
    role: c.role,
    seniority: c.seniority,
    practice: c.practice,
    about: c.about ?? '',
    skills: c.skills.map((s) => ({ name: s.name, level: LEVEL_LABELS[s.level] })),
    goals: c.goals,
    pastProjects: c.pastProjects.map(({ name, client, role, start, end, summary, skills }) => ({ name, client, role, start, end, summary, skills: skills ?? [] })),
  });
}
