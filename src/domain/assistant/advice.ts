import { LEVEL_LABELS } from '../talent/skillLevels';
import { type Consultant, type SkillLevel } from '../talent/types';
import { freeShare, freeShareIfConfirmedOnly } from '../availability/availability';
import { dayOffset, formatRelative, formatShort, fromToday, isOlderThanSixMonths } from '../../shared/lib/dates';
import { fromText } from './describe';
import { LAST_START_DAY, isEmptyCriteria } from './interpret';
import { findPeople } from './search';
import { joinList } from './text';
import type { Alternative, SearchCriteria } from './types';

const MAX_IDEAS = 3;
const MAX_ALTERNATIVES = 3;
const FEW_PEOPLE = 2;
const SOME_FREE_TIME = 20;
const DAYS_PER_WEEK = 7;

export interface Advice {
  ideas: string[];
  alternatives: Alternative[];
}

type Filters = SearchCriteria['filters'];

const withFilters = (c: SearchCriteria, changes: Partial<Filters>): SearchCriteria => ({
  ...c,
  filters: { ...c.filters, ...changes },
});

/** The same search with one condition eased at a time. */
function easedSearches(c: SearchCriteria): Alternative[] {
  const f = c.filters;
  const strict = f.skills.filter((s) => s.minLevel > 1);
  return [
    f.locations.length > 0 && { label: 'Any location', criteria: withFilters(c, { locations: [] }) },
    f.seniority.length > 0 && { label: 'Any seniority', criteria: withFilters(c, { seniority: [] }) },
    strict.length > 0 && {
      label: `Any level of ${joinList(strict.map((s) => s.name))}`,
      criteria: withFilters(c, { skills: f.skills.map((s) => ({ ...s, minLevel: 0 })) }),
    },
    f.minFree > SOME_FREE_TIME && { label: `At least ${SOME_FREE_TIME}% free`, criteria: withFilters(c, { minFree: SOME_FREE_TIME }) },
    f.languages.length > 0 && { label: 'Any language', criteria: withFilters(c, { languages: [] }) },
    ...(f.skills.length > 1
      ? f.skills.map((s) => ({ label: `Without ${s.name}`, criteria: withFilters(c, { skills: f.skills.filter((x) => x !== s) }) }))
      : []),
  ].filter((a): a is Alternative => Boolean(a) && !isEmptyCriteria((a as Alternative).criteria));
}

/** The first later week in which more people are free. */
function laterStart(people: Consultant[], c: SearchCriteria, found: number): Alternative | undefined {
  if (!c.filters.minFree) return undefined;
  for (let day = dayOffset(c.filters.from) + DAYS_PER_WEEK; day <= LAST_START_DAY; day += DAYS_PER_WEEK) {
    const criteria = withFilters(c, { from: fromToday(day) });
    if (findPeople(people, criteria).length > found) return { label: `Start ${formatShort(criteria.filters.from)}`, criteria };
  }
  return undefined;
}

function alternativesTo(people: Consultant[], c: SearchCriteria, found: number): Alternative[] {
  const later = laterStart(people, c, found);
  return [...(later ? [later] : []), ...easedSearches(c)]
    .map((a) => ({ ...a, count: findPeople(people, a.criteria).length }))
    .filter((a) => a.count > found)
    .slice(0, MAX_ALTERNATIVES)
    .map(({ label, criteria, count }) => ({ label: `${label} (${count})`, criteria }));
}

/** People left out only because of a booking that isn't confirmed. */
function tentativeIdea(people: Consultant[], c: SearchCriteria, foundIds: string[]): string | undefined {
  const { minFree, from } = c.filters;
  if (!minFree) return undefined;
  const held = findPeople(people, withFilters(c, { minFree: 0 }))
    .filter((p) => !foundIds.includes(p.id) && freeShareIfConfirmedOnly(p.id, dayOffset(from)) >= minFree)
    .map((p) => people.find((x) => x.id === p.id)!.name);
  if (!held.length) return undefined;
  return `${joinList(held)} would also fit if a tentative booking falls through. Worth asking how likely that is.`;
}

/** Someone less senior who has every skill at Strong or above. */
function seniorityIdea(people: Consultant[], c: SearchCriteria): string | undefined {
  const { seniority, skills } = c.filters;
  if (!seniority.includes('Senior') || seniority.includes('Mid') || !skills.length) return undefined;
  const strongSkills = skills.map((s) => ({ ...s, minLevel: Math.max(3, s.minLevel) }));
  const [first] = findPeople(people, withFilters(c, { seniority: ['Mid'], skills: strongSkills }));
  const person = first && people.find((p) => p.id === first.id);
  return person && `Does it have to be a senior? ${person.name} is mid-level but strong in ${joinList(skills.map((s) => s.name))}.`;
}

function growthIdea(people: Consultant[], c: SearchCriteria, foundIds: string[]): string | undefined {
  const { skills, from, minFree } = c.filters;
  const keen = people.find(
    (p) =>
      !foundIds.includes(p.id) &&
      skills.some((s) => p.goals.skillsToGrow.includes(s.name)) &&
      freeShare(p.id, dayOffset(from)) >= Math.max(minFree, SOME_FREE_TIME),
  );
  if (!keen) return undefined;
  const wanted = skills.filter((s) => keen.goals.skillsToGrow.includes(s.name)).map((s) => s.name);
  return `${keen.name} wants to grow in ${joinList(wanted)} and has free time from ${fromText(from)}. Could they join as a second person?`;
}

function staleIdea(found: Consultant[]): string | undefined {
  const stale = found.find((p) => isOlderThanSixMonths(p.lastUpdated));
  return stale && `${stale.name}'s profile was last updated ${formatRelative(stale.lastUpdated)}. Check it with them before you decide.`;
}

/** What a thoughtful colleague would add to a search result. Every point comes from the data. */
export function adviseOnSearch(people: Consultant[], c: SearchCriteria, foundIds: string[]): Advice {
  const found = people.filter((p) => foundIds.includes(p.id));
  const isOpenList = c.status || isEmptyCriteria(c);
  if (isOpenList) return { ideas: [], alternatives: [] };
  const ideas = [
    foundIds.length === 1 ? `Only ${found[0].name} fits, so you have no backup. Which condition matters least?` : undefined,
    tentativeIdea(people, c, foundIds),
    seniorityIdea(people, c),
    growthIdea(people, c, foundIds),
    staleIdea(found),
  ];
  return {
    ideas: ideas.filter((i): i is string => Boolean(i)).slice(0, MAX_IDEAS),
    alternatives: foundIds.length <= FEW_PEOPLE ? alternativesTo(people, c, foundIds.length) : [],
  };
}

interface Scored {
  person: Consultant;
  free: number;
  wantsIt: boolean;
  score: number;
}

const FULL_SHARE = 100;
const MAX_LEVEL = 4;

/** Skill level and free time count equally; wanting to grow in the skill breaks near ties. */
function scoreFor(person: Consultant, { filters }: SearchCriteria): Scored {
  const levels = filters.skills.map((s) => person.skills.find((x) => x.name === s.name)?.level ?? 0);
  const skill = levels.length ? levels.reduce<number>((sum, l) => sum + l, 0) / (levels.length * MAX_LEVEL) : 0;
  const free = freeShare(person.id, dayOffset(filters.from));
  const wantsIt = filters.skills.some((s) => person.goals.skillsToGrow.includes(s.name));
  return { person, free, wantsIt, score: skill + free / FULL_SHARE + (wantsIt ? 0.1 : 0) };
}

function reasonsFor({ person, free, wantsIt }: Scored, { filters }: SearchCriteria): string {
  const levels = filters.skills.flatMap((s) => {
    const own = person.skills.find((x) => x.name === s.name);
    return own ? [`${LEVEL_LABELS[own.level as SkillLevel]} in ${s.name}`] : [];
  });
  const availability = free ? `${free}% free from ${fromText(filters.from)}` : `not free from ${fromText(filters.from)}`;
  return joinList([...levels, availability, ...(wantsIt ? ['keen to grow in it'] : [])]);
}

/** The case against the strongest candidate, followed by the general points about the search. */
export function challengeSearch(people: Consultant[], c: SearchCriteria): string[] {
  const ids = findPeople(people, c).map((p) => p.id);
  const [first] = people
    .filter((p) => ids.includes(p.id))
    .map((p) => scoreFor(p, c))
    .sort((a, b) => b.score - a.score);
  const { ideas } = adviseOnSearch(people, c, ids);
  if (!first) return ideas;
  const { person, free } = first;
  const weakest = c.filters.skills
    .flatMap((s) => person.skills.filter((x) => x.name === s.name))
    .find((s) => s.level < MAX_LEVEL);
  const doubts = [
    free < FULL_SHARE && `${person.name} looks strongest, but is ${free ? `only ${free}%` : 'not'} free from ${fromText(c.filters.from)}. Is that enough?`,
    weakest && `${person.name} is ${LEVEL_LABELS[weakest.level]} in ${weakest.name}, not Expert. Will they need support?`,
    !c.filters.skills.length && 'You named no must-have skill. Which one would make the project fail if it were missing?',
  ].filter((d): d is string => Boolean(d));
  return [...doubts, ...ideas];
}

export interface Recommendation {
  text: string;
  ids: string[];
}

/** A first pick with its reasons, a runner-up, and what could change the choice. */
export function recommend(people: Consultant[], c: SearchCriteria): Recommendation | undefined {
  const ids = findPeople(people, c).map((p) => p.id);
  const ranked = people
    .filter((p) => ids.includes(p.id))
    .map((p) => scoreFor(p, c))
    .sort((a, b) => b.score - a.score);
  if (!ranked.length) return undefined;
  const free = ranked.filter((s) => s.free > 0);
  if (!free.length) {
    return { text: `I wouldn't pick anyone yet: nobody on this list is free from ${fromText(c.filters.from)}. Can the start move?`, ids: [] };
  }
  const [first, second] = free;
  const lines = [
    `I'd start with ${first.person.name}: ${reasonsFor(first, c)}.`,
    first.person.goals.preferredNextProject && `Their wish for the next project: “${first.person.goals.preferredNextProject}” Does yours match that?`,
    second && `My second choice is ${second.person.name}: ${reasonsFor(second, c)}.`,
    'I only weigh skill level and free time. You know the client and the team, so what would change the choice?',
  ];
  return { text: lines.filter(Boolean).join('\n'), ids: [first, second].filter(Boolean).map((s) => s.person.id) };
}
