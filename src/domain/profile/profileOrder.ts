import type { PastProject, Skill } from '../talent/types';

export function byLevelThenName(a: Skill, b: Skill): number {
  return b.level - a.level || a.name.localeCompare(b.name);
}

export function byEndDateNewestFirst(a: PastProject, b: PastProject): number {
  return b.end.localeCompare(a.end);
}
