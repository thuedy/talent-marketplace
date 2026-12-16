import { z } from 'zod';
// The server runs this file directly in Node, which needs file extensions in imports.
import { apiResponseSchema } from '../../shared/api/apiResponse.ts';
import { failureCodeSchema } from '../../shared/api/failureCode.ts';

/** What the browser sends to /api/skill-level and /api/skill-ideas, and what they answer. */

export const MIN_DESCRIPTION_LENGTH = 15;

export const skillLevelRequestSchema = z.object({
  today: z.string(),
  skill: z.string().trim().min(1).max(80),
  description: z.string().trim().min(MIN_DESCRIPTION_LENGTH).max(3000),
});

/** One choice per question, in the order of the question's options, plus "unclear". Words, not numbers, read better to the model. */
export const AI_CHOICES = {
  experience: ['training_or_side_projects_only', 'one_client_project', 'two_to_four_projects', 'five_or_more_projects', 'unclear'],
  independence: ['contributes_with_guidance', 'does_it_independently', 'leads_and_reviews_others', 'company_go_to_person', 'unclear'],
  coaching: ['not_yet', 'paired_with_or_helped_colleagues', 'coaches_or_runs_trainings', 'shapes_methods_talks_or_hiring', 'unclear'],
  recency: ['within_6_months', '6_to_18_months_ago', 'over_18_months_ago', 'unclear'],
} as const;

export const skillLevelAnswerSchema = z.object({
  experience: z.enum(AI_CHOICES.experience),
  independence: z.enum(AI_CHOICES.independence),
  coaching: z.enum(AI_CHOICES.coaching),
  recency: z.enum(AI_CHOICES.recency),
  evidence: z.string(),
});

export const skillIdeasRequestSchema = z.object({
  profile: z.string().min(2).max(30_000),
  catalog: z.array(z.string().max(80)).max(400),
});

export const skillIdeasAnswerSchema = z.object({
  skills: z.array(z.object({ name: z.string(), reason: z.string() })),
});

export const skillLevelResponseSchema = apiResponseSchema(skillLevelAnswerSchema, failureCodeSchema);
export const skillIdeasResponseSchema = apiResponseSchema(skillIdeasAnswerSchema, failureCodeSchema);

export type SkillLevelRequest = z.infer<typeof skillLevelRequestSchema>;
export type SkillLevelAnswer = z.infer<typeof skillLevelAnswerSchema>;
export type SkillIdeasRequest = z.infer<typeof skillIdeasRequestSchema>;
export type SkillIdeasAnswer = z.infer<typeof skillIdeasAnswerSchema>;
