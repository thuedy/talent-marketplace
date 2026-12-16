import type { Consultant } from '../talent/types';

export interface SkillSuggestion {
  name: string;
  /** Where the idea comes from, short enough for a tag, e.g. "Project history". */
  tag: string;
  /** Why we suggest it, e.g. "Used on Customer self-service portal". */
  reason: string;
}

export interface SuggestionGroup {
  id: 'projects' | 'goals' | 'practice' | 'related';
  title: string;
  description: string;
  skills: SkillSuggestion[];
}

const lower = (s: string) => s.toLowerCase();

/**
 * Skill ideas for the guided check, so people don't have to know the whole catalogue.
 * Each skill appears in one group only (the first that matches), and never if it's already on the profile.
 */
export function suggestSkills(me: Consultant, everyone: Consultant[], perGroup = 6): SuggestionGroup[] {
  const taken = new Set(me.skills.map((s) => lower(s.name)));
  const claim = (name: string) => {
    if (taken.has(lower(name))) return false;
    taken.add(lower(name));
    return true;
  };

  // 1. Skills tagged on my own past projects but missing from my skills.
  const fromProjects: SkillSuggestion[] = [];
  for (const p of me.pastProjects) {
    for (const name of p.skills ?? []) {
      if (claim(name)) fromProjects.push({ name, tag: 'Project history', reason: `Used on ${p.name}` });
    }
  }

  // 2. Skills I want to grow: I may already have the basics.
  const fromGoals: SkillSuggestion[] = me.goals.skillsToGrow
    .filter(claim)
    .map((name) => ({ name, tag: 'Your goals', reason: 'On your skills to grow. You may already have the basics.' }));

  // 3. Common in my practice: listed by others in the same practice.
  const peers = everyone.filter((c) => c.id !== me.id && c.practice === me.practice);
  const practiceCounts = countSkills(peers);
  const fromPractice: SkillSuggestion[] = [...practiceCounts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .filter(([name]) => claim(name))
    .slice(0, perGroup)
    .map(([name, n]) => ({ name, tag: `Common in ${me.practice}`, reason: `${n} of ${peers.length} people in ${me.practice} list it` }));

  // 4. Often listed together with my strongest skills.
  const mine = [...me.skills].sort((a, b) => b.level - a.level).slice(0, 4);
  const related: SkillSuggestion[] = [];
  const scores = new Map<string, { score: number; with: string }>();
  for (const c of everyone) {
    if (c.id === me.id) continue;
    const theirs = new Set(c.skills.map((s) => lower(s.name)));
    const shared = mine.filter((m) => theirs.has(lower(m.name)));
    if (!shared.length) continue;
    for (const s of c.skills) {
      const prev = scores.get(s.name);
      scores.set(s.name, { score: (prev?.score ?? 0) + shared.length, with: prev?.with ?? shared[0].name });
    }
  }
  [...scores.entries()]
    .sort((a, b) => b[1].score - a[1].score || a[0].localeCompare(b[0]))
    .forEach(([name, { with: w }]) => {
      if (related.length < perGroup && claim(name)) related.push({ name, tag: `Goes with ${w}`, reason: `Often listed with ${w}` });
    });

  return [
    {
      id: 'projects',
      title: 'From your projects',
      description: 'Tagged on your past projects, but not on your profile yet.',
      skills: fromProjects.slice(0, perGroup),
    },
    {
      id: 'goals',
      title: 'From your growth goals',
      description: 'Skills you want to grow. If you already use them a bit, add them at a starting level.',
      skills: fromGoals.slice(0, perGroup),
    },
    {
      id: 'practice',
      title: `Common in ${me.practice}`,
      description: `What other people in ${me.practice} have on their profiles.`,
      skills: fromPractice,
    },
    {
      id: 'related',
      title: 'Often go together with your skills',
      description: 'People with similar skills to yours also list these.',
      skills: related,
    },
  ].filter((g) => g.skills.length > 0) as SuggestionGroup[];
}

/** A short, varied list for the profile: one suggestion from each group in turn, until `max`. */
export function recommendSkills(me: Consultant, everyone: Consultant[], max = 6): SkillSuggestion[] {
  const queues = suggestSkills(me, everyone).map((g) => g.skills);
  const picked: SkillSuggestion[] = [];
  for (let round = 0; picked.length < max && queues.some((q) => q.length > round); round++) {
    for (const queue of queues) {
      if (picked.length < max && queue[round]) picked.push(queue[round]);
    }
  }
  return picked;
}

function countSkills(people: Consultant[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const c of people) for (const s of c.skills) m.set(s.name, (m.get(s.name) ?? 0) + 1);
  return m;
}

/** Past projects of this person that are tagged with the skill: shown as evidence next to the questions. */
export function projectsWithSkill(me: Consultant, skill: string) {
  return me.pastProjects.filter((p) => (p.skills ?? []).some((s) => lower(s) === lower(skill)));
}
