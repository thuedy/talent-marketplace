import { LEVEL_LABELS } from '../talent/skillLevels';
import type { SkillLevel } from '../talent/types';

/**
 * The guided skill check. Not a quiz: four questions about concrete experience,
 * mapped to the 1–4 levels so people don't have to guess what "3 out of 4" means.
 */

export type QuestionKey = 'experience' | 'independence' | 'coaching' | 'recency';

export interface AnswerOption {
  value: number;
  label: string;
  hint?: string;
}

export interface Question {
  key: QuestionKey;
  prompt: (skill: string) => string;
  options: AnswerOption[];
}

export type Answers = Partial<Record<QuestionKey, number>>;

export const QUESTIONS: Question[] = [
  {
    key: 'experience',
    prompt: (skill) => `How much have you used ${skill} on real work?`,
    options: [
      { value: 0, label: 'Only in courses, training or side projects' },
      { value: 1, label: 'On one client project' },
      { value: 2, label: 'On 2–4 projects' },
      { value: 3, label: 'On 5 or more projects' },
    ],
  },
  {
    key: 'independence',
    prompt: (skill) => `When ${skill} comes up on a project, what's your part?`,
    options: [
      { value: 1, label: 'I contribute, with someone guiding me' },
      { value: 2, label: 'I do it on my own, start to finish' },
      { value: 3, label: 'I lead it and review other people’s work' },
      { value: 4, label: 'People across the company come to me for it' },
    ],
  },
  {
    key: 'coaching',
    prompt: (skill) => `Have you helped others get better at ${skill}?`,
    options: [
      { value: 0, label: 'Not yet' },
      { value: 1, label: 'I’ve paired with or helped colleagues' },
      { value: 2, label: 'I coach people or run trainings' },
      { value: 3, label: 'I shape how we do it: methods, talks, hiring' },
    ],
  },
  {
    key: 'recency',
    prompt: (skill) => `When did you last use ${skill}?`,
    options: [
      { value: 0, label: 'In the last 6 months' },
      { value: 1, label: '6–18 months ago' },
      { value: 2, label: 'More than 18 months ago' },
    ],
  },
];

export interface Assessment {
  /** Undefined until the questions that decide the level are answered. */
  level?: SkillLevel;
  /** Plain-language reasons, in the order they were applied. */
  reasons: string[];
  complete: boolean;
}

const EXPERIENCE_CAP: SkillLevel[] = [1, 2, 3, 4]; // by experience answer 0–3
const COACHING_CAP: SkillLevel[] = [2, 3, 4, 4]; // by coaching answer 0–3

export function assess(a: Answers): Assessment {
  const complete = QUESTIONS.every((q) => a[q.key] !== undefined);
  if (a.independence === undefined || a.experience === undefined) return { reasons: [], complete };

  const reasons: string[] = [];
  let level = a.independence as SkillLevel;
  reasons.push(`Your part on projects points to ${LEVEL_LABELS[level]}.`);

  const expCap = EXPERIENCE_CAP[a.experience];
  if (expCap < level) {
    level = expCap;
    reasons.push(
      a.experience === 0
        ? `Without client project experience yet, ${LEVEL_LABELS[level]} is the honest start.`
        : `${LEVEL_LABELS[level]} for now: higher levels usually come with more projects behind you.`,
    );
  }

  if (a.coaching !== undefined) {
    const coachCap = COACHING_CAP[a.coaching];
    if (coachCap < level) {
      level = coachCap;
      reasons.push(
        level === 2
          ? 'Strong means you also coach others. Once you do, this goes up.'
          : 'Expert means you shape how the company does it, e.g. trainings or methods.',
      );
    }
  }

  if (a.recency === 2 && level > 1) {
    level = (level - 1) as SkillLevel;
    reasons.push(`One level lower because it's been a while. Change it back if you're still sharp.`);
  }

  if (reasons.length === 1 && complete) reasons.push(`Your experience and coaching back up ${LEVEL_LABELS[level]}.`);

  return { level, reasons, complete };
}
