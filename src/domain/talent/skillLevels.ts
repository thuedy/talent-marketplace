import type { SkillLevel } from './types';

export const SKILL_LEVELS: readonly SkillLevel[] = [1, 2, 3, 4];
export const MAX_SKILL_LEVEL = SKILL_LEVELS.length;

export const LEVEL_LABELS: Record<SkillLevel, string> = {
  1: 'Basic',
  2: 'Working',
  3: 'Strong',
  4: 'Expert',
};

export const LEVEL_DESCRIPTIONS: Record<SkillLevel, string> = {
  1: 'Has used it, still needs guidance',
  2: 'Can work on it independently',
  3: 'Can lead the work and coach others',
  4: 'Go-to person in the company',
};

/** "Strong – Can lead the work and coach others": used wherever a skill level is explained. */
export function levelTooltip(level: SkillLevel): string {
  return `${LEVEL_LABELS[level]} – ${LEVEL_DESCRIPTIONS[level]}`;
}
