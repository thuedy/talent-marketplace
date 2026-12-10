import type { Consultant, Skill } from '../data/types';

/** Top skills, with any skills the user filtered on shown first, then by level. */
export function topSkills(c: Consultant, preferred: string[], count = 3): Skill[] {
  return [...c.skills]
    .sort((a, b) => {
      const pa = preferred.includes(a.name) ? 1 : 0;
      const pb = preferred.includes(b.name) ? 1 : 0;
      return pb - pa || b.level - a.level;
    })
    .slice(0, count);
}
