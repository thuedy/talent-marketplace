import type { Consultant, PastProject } from '../talent/types';

export interface SkillSuggestion {
  name: string;
  /** Why we suggest it, e.g. "Used on Customer self-service portal". */
  reason: string;
}

type GroupId = 'projects' | 'goals' | 'practice' | 'related';

export interface SuggestionGroup {
  id: GroupId;
  title: string;
  description: string;
  skills: SkillSuggestion[];
}

const DEFAULT_PER_GROUP = 6;
const DEFAULT_RECOMMENDATIONS = 6;
const MIN_PEERS_LISTING_SKILL = 2;
const STRONGEST_SKILL_COUNT = 4;

const lower = (s: string) => s.toLowerCase();

/**
 * Skill ideas for the guided check, so people don't have to know the whole catalogue.
 * Each skill appears in one group only (the first with room for it), and never if it's already on the profile.
 */
export function suggestSkills(me: Consultant, everyone: Consultant[], perGroup = DEFAULT_PER_GROUP): SuggestionGroup[] {
  const others = everyone.filter((c) => c.id !== me.id);
  const candidatesByGroup: [GroupId, SkillSuggestion[]][] = [
    ['projects', fromProjects(me)],
    ['goals', fromGoals(me)],
    ['practice', fromPractice(me, others)],
    ['related', fromRelatedSkills(me, others)],
  ];

  let taken = new Set(me.skills.map((s) => lower(s.name)));
  const groups: SuggestionGroup[] = [];
  for (const [id, candidates] of candidatesByGroup) {
    const skills = pickUntaken(candidates, taken, perGroup);
    taken = new Set([...taken, ...skills.map((s) => lower(s.name))]);
    if (skills.length) groups.push({ id, ...groupText(id, me), skills });
  }
  return groups;
}

/** A short, varied list for the profile: one suggestion from each group in turn, until `max`. */
export function recommendSkills(me: Consultant, everyone: Consultant[], max = DEFAULT_RECOMMENDATIONS): SkillSuggestion[] {
  const queues = suggestSkills(me, everyone).map((g) => g.skills);
  const picked: SkillSuggestion[] = [];
  for (let round = 0; picked.length < max && queues.some((q) => q.length > round); round++) {
    for (const queue of queues) {
      if (picked.length < max && queue[round]) picked.push(queue[round]);
    }
  }
  return picked;
}

/** Past projects of this person that are tagged with the skill: shown as evidence next to the questions. */
export function projectsWithSkill(me: Consultant, skill: string): PastProject[] {
  return me.pastProjects.filter((p) => (p.skills ?? []).some((s) => lower(s) === lower(skill)));
}

function pickUntaken(candidates: SkillSuggestion[], taken: ReadonlySet<string>, limit: number): SkillSuggestion[] {
  const picked: SkillSuggestion[] = [];
  const seen = new Set(taken);
  for (const candidate of candidates) {
    if (picked.length >= limit) break;
    if (seen.has(lower(candidate.name))) continue;
    seen.add(lower(candidate.name));
    picked.push(candidate);
  }
  return picked;
}

function fromProjects(me: Consultant): SkillSuggestion[] {
  return me.pastProjects.flatMap((p) => (p.skills ?? []).map((name) => ({ name, reason: `Used on ${p.name}` })));
}

function fromGoals(me: Consultant): SkillSuggestion[] {
  return me.goals.skillsToGrow.map((name) => ({ name, reason: 'On your skills to grow' }));
}

function fromPractice(me: Consultant, others: Consultant[]): SkillSuggestion[] {
  const peers = others.filter((c) => c.practice === me.practice);
  return [...countSkills(peers).entries()]
    .filter(([, count]) => count >= MIN_PEERS_LISTING_SKILL)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, reason: `${count} of ${peers.length} people in ${me.practice} list it` }));
}

/** Skills listed by people who share my strongest skills, most shared first. */
function fromRelatedSkills(me: Consultant, others: Consultant[]): SkillSuggestion[] {
  const strongest = [...me.skills].sort((a, b) => b.level - a.level).slice(0, STRONGEST_SKILL_COUNT);
  const scores = new Map<string, { score: number; with: string }>();
  for (const other of others) {
    const theirs = new Set(other.skills.map((s) => lower(s.name)));
    const shared = strongest.filter((s) => theirs.has(lower(s.name)));
    if (!shared.length) continue;
    for (const s of other.skills) {
      const prev = scores.get(s.name);
      scores.set(s.name, { score: (prev?.score ?? 0) + shared.length, with: prev?.with ?? shared[0].name });
    }
  }
  return [...scores.entries()]
    .sort((a, b) => b[1].score - a[1].score || a[0].localeCompare(b[0]))
    .map(([name, { with: w }]) => ({ name, reason: `Often listed with ${w}` }));
}

function countSkills(people: Consultant[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const c of people) for (const s of c.skills) counts.set(s.name, (counts.get(s.name) ?? 0) + 1);
  return counts;
}

function groupText(id: GroupId, me: Consultant): Pick<SuggestionGroup, 'title' | 'description'> {
  switch (id) {
    case 'projects':
      return { title: 'From your projects', description: 'Tagged on your past projects, but not on your profile yet.' };
    case 'goals':
      return {
        title: 'From your growth goals',
        description: 'Skills you want to grow. If you already use them a bit, add them at a starting level.',
      };
    case 'practice':
      return { title: `Common in ${me.practice}`, description: `What other people in ${me.practice} have on their profiles.` };
    case 'related':
      return { title: 'Often go together with your skills', description: 'People with similar skills to yours also list these.' };
  }
}
