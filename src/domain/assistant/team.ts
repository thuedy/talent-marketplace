import type { Consultant } from '../talent/types';
import { fromText } from './describe';
import { sectionsMentioning } from './directory';
import { firstName } from './people';
import { findPeople } from './search';
import { joinList } from './text';
import type { PersonResult, TeamRole } from './types';

const OPTIONS_PER_ROLE = 2;

export interface TeamProposal {
  text: string;
  people: PersonResult[];
  ideas: string[];
}

interface FilledRole {
  label: string;
  options: Consultant[];
}

const mentionsAny = (c: Consultant, keywords: string[]) => keywords.some((k) => sectionsMentioning(c, k).length > 0);

/** Fill roles in order; nobody is proposed twice, and people with the right background come first. */
function fillRoles(people: Consultant[], roles: TeamRole[], keywords: string[]): FilledRole[] {
  return roles.reduce<FilledRole[]>((filled, { label, criteria }) => {
    const taken = filled.flatMap((r) => r.options.map((o) => o.id));
    const candidates = findPeople(people, criteria)
      .filter((p) => !taken.includes(p.id))
      .map((p) => people.find((c) => c.id === p.id)!);
    const related = candidates.filter((c) => mentionsAny(c, keywords));
    const others = candidates.filter((c) => !related.includes(c));
    return [...filled, { label, options: [...related, ...others].slice(0, OPTIONS_PER_ROLE) }];
  }, []);
}

function teamIdeas(filled: FilledRole[], keywords: string[]): string[] {
  const gaps = filled.filter((r) => !r.options.length).map((r) => r.label);
  const firstPicks = filled.flatMap((r) => r.options.slice(0, 1));
  const places = Array.from(new Set(firstPicks.map((c) => c.location)));
  const shared = firstPicks.length ? firstPicks[0].languages.filter((l) => firstPicks.every((c) => c.languages.includes(l))) : [];
  const related = filled.flatMap((r) => r.options).filter((c) => mentionsAny(c, keywords));
  return [
    gaps.length > 0 && `I found nobody for ${joinList(gaps)}. Could that role start later, or be combined with another?`,
    firstPicks.length > 1 && places.length > 1 && `The first choices are in ${joinList(places)}. Is remote work fine, or should they sit together?`,
    firstPicks.length > 1 && shared.length > 0 && `They share ${joinList(shared)}. Does the client need another language?`,
    keywords.length > 0 &&
      (related.length
        ? `${joinList(related.map(firstName))} mention ${joinList(keywords.map((k) => `“${k}”`))}, so I put them first.`
        : `None of them mention ${joinList(keywords.map((k) => `“${k}”`))}. How much does that background matter?`),
  ].filter((i): i is string => Boolean(i));
}

export function proposeTeam(people: Consultant[], roles: TeamRole[], keywords: string[]): TeamProposal {
  const filled = fillRoles(people, roles, keywords);
  const { minFree, from } = roles[0].criteria.filters;
  return {
    text: `Here's a first idea for the team, with everyone at least ${minFree}% free for 4 weeks from ${fromText(from)}. Treat it as a starting point:`,
    people: filled.flatMap((r) => r.options.map((c, i) => ({ id: c.id, reason: `${r.label}: ${i ? 'alternative' : 'first choice'}` }))),
    ideas: teamIdeas(filled, keywords),
  };
}
