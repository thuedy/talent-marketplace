import { ME_ID } from '../talent/mock';
import type { Consultant } from '../talent/types';
import { availabilityHeadline } from '../availability/availability';
import { dateAtOffset, formatLong, formatShort } from '../../shared/lib/dates';
import { writeFilters } from '../people/filters';
import { adviseOnSearch, challengeSearch, recommend } from './advice';
import { describeCriteria } from './describe';
import { buildDirectory, type Directory } from './directory';
import { LAST_START_DAY, interpret, isEmptyCriteria } from './interpret';
import { firstName } from './people';
import { answerAboutPerson } from './personAnswer';
import { findPeople, findSimilar, fitsPeopleFilters } from './search';
import { proposeTeam } from './team';
import { joinList } from './text';
import type { ChatContext, Question, Reply, SearchCriteria } from './types';

const MAX_SIMILAR = 5;

export const STARTER_QUESTIONS = [
  'Design support',
  'Agentic AI',
  'Tech lead',
  'User research',
  'Frontend development',
  'Backend development',
  'Cloud and DevOps',
  'Data engineering',
];
const TEAM_EXAMPLE = 'I need a designer and a tech lead next month';

const HELP =
  'I can find people by skill, level, role, location, language and availability, and answer questions about one person. I can also suggest a team, and you can ask who I would pick or challenge my answer.';

function reply(text: string, context: ChatContext, extra: Partial<Reply> = {}): Reply {
  return { text, context, people: [], notes: [], ideas: [], alternatives: [], suggestions: [], ...extra };
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** When nobody has a skill, people who want to grow in it are the next best lead. */
function growthLeads(dir: Directory, { filters }: SearchCriteria): string {
  const unlisted = filters.skills.filter(({ name }) => !dir.consultants.some((c) => c.skills.some((s) => s.name === name)));
  return unlisted
    .map(({ name }) => {
      const keen = dir.consultants.filter((c) => c.goals.skillsToGrow.includes(name)).map((c) => c.name);
      return `Nobody lists ${name} as a skill.${keen.length ? ` ${joinList(keen)} would like to grow in it.` : ''}`;
    })
    .join(' ');
}

function searchReply(criteria: SearchCriteria, dir: Directory): Reply {
  const people = findPeople(dir.consultants, criteria);
  const understood = capitalise(describeCriteria(criteria));
  // With a single match, "they" can only mean that person.
  const context: ChatContext = { criteria, personId: people.length === 1 ? people[0].id : undefined };
  const action = fitsPeopleFilters(criteria)
    ? { label: 'Open in People', to: `/?${writeFilters(criteria.filters)}` }
    : undefined;

  const { ideas, alternatives } = adviseOnSearch(dir.consultants, criteria, people.map((p) => p.id));
  if (!people.length) {
    const hint = growthLeads(dir, criteria) || (alternatives.length ? 'Which condition could you give up?' : 'Try fewer conditions.');
    return reply(`Nobody fits all of that. ${hint}\nI looked for: ${understood}.`, context, { ideas, alternatives, suggestions: ['Start over'] });
  }
  const count = people.length === 1 ? '1 person' : `${people.length} people`;
  const suggestions = [
    ...(people.length > 1 && !criteria.status ? ['Who would you pick?'] : []),
    ...(criteria.filters.minFree || criteria.status ? [] : ['Which of them are free now?']),
  ];
  return reply(`${count}: ${understood}.`, context, { people, action, ideas, alternatives, suggestions });
}

const THINK_TOGETHER = [
  "Let's think it through. Three things would help me:",
  '• What is the project, and which roles do you need?',
  '• When does it start?',
  '• What would hurt most if it were missing: a skill, seniority or location?',
].join('\n');

function adviceReply(criteria: SearchCriteria | undefined, dir: Directory, context: ChatContext): Reply {
  if (!criteria || criteria.status) return reply(THINK_TOGETHER, context, { suggestions: [TEAM_EXAMPLE] });
  const pick = recommend(dir.consultants, criteria);
  if (!pick) return searchReply(criteria, dir);
  const matches = findPeople(dir.consultants, criteria).map((p) => p.id);
  return reply(pick.text, { ...context, criteria, personId: pick.ids[0] }, {
    people: pick.ids.map((id) => ({ id })),
    ...adviseOnSearch(dir.consultants, criteria, matches),
    suggestions: ['Challenge this choice'],
  });
}

function challengeReply(criteria: SearchCriteria | undefined, dir: Directory, context: ChatContext): Reply {
  if (!criteria || criteria.status) return reply(THINK_TOGETHER, context, { suggestions: [TEAM_EXAMPLE] });
  const ideas = challengeSearch(dir.consultants, criteria);
  const matches = findPeople(dir.consultants, criteria).map((p) => p.id);
  const { alternatives } = adviseOnSearch(dir.consultants, criteria, matches);
  const text = ideas.length
    ? `Let me argue against it. You asked for: ${describeCriteria(criteria)}.`
    : "I can't find a weak point in the data. What I can't see is how they work with this client or team. Do you know anyone who has worked with them?";
  return reply(text, { ...context, criteria }, { ideas, alternatives, suggestions: ['Who would you pick?'] });
}

function personReply(q: Extract<Question, { kind: 'person' }>, c: Consultant, context: ChatContext): Reply {
  const name = firstName(c);
  const followUps = [
    { topic: 'availability', text: `When is ${name} free?` },
    { topic: 'goals', text: `What are ${name}'s goals?` },
    { topic: 'similar', text: `Who could replace ${name}?` },
  ];
  return reply(answerAboutPerson(c, q), { ...context, personId: c.id, topic: q.topic }, {
    people: [{ id: c.id }],
    suggestions: followUps.filter((f) => f.topic !== q.topic).map((f) => f.text),
  });
}

function similarReply(target: Consultant, criteria: SearchCriteria, dir: Directory, context: ChatContext): Reply {
  const people = findSimilar(dir.consultants, target, criteria).slice(0, MAX_SIMILAR);
  const limits = isEmptyCriteria(criteria) ? '' : ` (${describeCriteria(criteria)})`;
  const text = people.length
    ? `Closest to ${target.name} by shared skills${limits}:`
    : `No one shares skills with ${target.name}${limits}.`;
  return reply(text, { ...context, personId: target.id }, { people });
}

function compareReply(q: Extract<Question, { kind: 'compare' }>, get: (id: string) => Consultant, context: ChatContext): Reply {
  const people = q.personIds.map((id) => ({
    id,
    reason: q.from
      ? answerAboutPerson(get(id), { topic: 'availability', skills: [], languages: [], from: q.from }).split('\n')[0]
      : `${get(id).seniority} ${get(id).role}, ${get(id).location} · ${availabilityHeadline(id).main}`,
  }));
  return reply('Here they are side by side:', { ...context, personId: undefined }, { people });
}

function answerQuestion(q: Question, dir: Directory, context: ChatContext): Reply {
  const get = (id: string) => dir.consultants.find((c) => c.id === id)!;
  switch (q.kind) {
    case 'search':
      return searchReply(q.criteria, dir);
    case 'person':
      return personReply(q, get(q.personId), context);
    case 'compare':
      return compareReply(q, get, context);
    case 'similar':
      return similarReply(get(q.personId), q.criteria, dir, context);
    case 'team':
      return reply('', context, proposeTeam(dir.consultants, q.roles, q.keywords));
    case 'advise':
      return adviceReply(q.criteria, dir, context);
    case 'challenge':
      return challengeReply(q.criteria, dir, context);
    case 'outOfRange':
      return reply(
        `I can't answer for ${formatLong(q.from)}. Bookings cover the next 6 months, so the latest start date I can check is ${formatShort(dateAtOffset(LAST_START_DAY))}.`,
        context,
      );
    case 'onePracticeOnly':
      return reply(`I can only look for one role at a time. Ask about ${joinList(q.found)} separately.`, context);
    case 'exclusion':
      return reply("I can't leave people out of a search yet. Ask for what you do want, for example “in Helsinki or Tampere”.", context);
    case 'shareComparison':
      return reply('I can only check a minimum of free time, for example “at least 50% free in March”.', context);
    case 'whichPerson':
      return reply('Who do you mean? Use their name, or open their profile and ask again.', context);
    case 'edit':
      return reply("I can't change profiles or bookings. You can edit your own profile yourself.", context, {
        action: { label: 'Edit my profile', to: `/people/${ME_ID}/edit` },
      });
    case 'reset':
      return reply('Starting fresh. What are you looking for?', {}, { suggestions: STARTER_QUESTIONS });
    case 'thanks':
      return reply("You're welcome.", context);
    case 'help':
      return reply(HELP, context, { suggestions: STARTER_QUESTIONS });
    case 'unknown':
      return reply(`I didn't understand that. ${HELP}`, context, { suggestions: STARTER_QUESTIONS });
  }
}

/** Run a changed search the user picked from the offered alternatives. */
export function askAlternative(criteria: SearchCriteria, consultants: Consultant[]): Reply {
  return searchReply(criteria, buildDirectory(consultants));
}

export function ask(message: string, consultants: Consultant[], context: ChatContext): Reply {
  const dir = buildDirectory(consultants);
  const { question, unrecognised, duration, readings = [] } = interpret(message, dir, context);
  const answer = answerQuestion(question, dir, context);
  const notes = [
    ...readings,
    unrecognised.length > 0 && `I ignored ${joinList(unrecognised.map((w) => `“${w}”`))}: not something I can search for.`,
    duration && `I always check 4 weeks from the start date, so “${duration}” made no difference.`,
  ].filter((n): n is string => Boolean(n));
  return { ...answer, notes };
}
