import { ME_ID } from '../talent/mock';
import type { Practice, Seniority } from '../talent/types';
import { AVAILABILITY_WINDOW_DAYS } from '../availability/availability';
import { HORIZON_DAYS, dayOffset } from '../../shared/lib/dates';
import { DEFAULT_FILTERS, type SkillFilter } from '../people/filters';
import { PRACTICE_TERMS, ROLE_WORD_TERMS, SENIORITY_TERMS, sectionsMentioning, type Directory } from './directory';
import { parseStartDate } from './parseDate';
import { extractPeople } from './people';
import { blank, extractTerms, normalise, remainingWords, uniqueValues, type TermMatch } from './text';
import type { ChatContext, Interpretation, PeopleStatus, PersonTopic, Question, SearchCriteria, TeamRole } from './types';
import { readTopics, topicNotes } from './topics';
import { IGNORED_WORDS, LEVEL_WORDS } from './vocabulary';

/** The lowest step in the "Free at least" filter: what plain "available" means. */
const ANY_FREE_TIME = 20;
const WORKING_DAYS = 5;
/** The last start date that still leaves a full 4-week window inside the timeline. */
export const LAST_START_DAY = HORIZON_DAYS - AVAILABILITY_WINDOW_DAYS;

const GREETING = /^ (hi|hello|hey|help|moi|hej)( there)? $| what can you (do|help)| how does this work| how do you work/;
const THANKS = /^ (ok |great |perfect )?(thanks|thank you|thx|cheers|kiitos|tack)( a lot| so much| very much)? $/;
const RESET = /^ (reset|clear|start over|start again|new search|forget (it|that|all that))\b/;
const EDIT = /^ (please |can you |could you )?(assign|add|update|change|edit|remove|delete|book)\b/;
const EXCLUSION = / (not|without|except|excluding|exclude|other than) /;
const FOLLOW_UP = /^ (and|also|only|just|but|or|what about|how about)\b| (which|who|any|some|one) of (them|those|these) /;
const ABOUT_ME = / (my (profile|skills?|goals?|availability|calendar|projects|bookings|languages|location)|am i|do i|who am i|(about|similar to|like|replace|instead of|cover for) me) /;
const ABOUT_THEM = / (they|their|them|he|him|his|she|her) /;
const ALTERNATIVE = / (replace|replacement|instead of|cover for|substitute|similar|alternatives?|same skills|else (has|have)|(someone|anyone|somebody|people|who is|who are) like) /;
const ADVISE =
  / (what do you think|ideas?|brainstorm(ing)?|who would you|which one would you|what would you do|your (opinion|recommendation|advice|view|pick)|recommend|best (option|choice)|help me (think|decide|choose)) /;
const CHALLENGE = / (challenge (me|this|that|my)|are you sure|what (could|can) go wrong|what are the risks|any risks) /;
const EVERYONE = / (everyone|everybody|all (the )?(people|consultants)) /;
const GROWTH = / (learn|learning|grow|growing|interested in|improve|get better) /g;
const HAS_SKILL = / (know|knows|has|have|with|use|uses|expert|experts|strong|skilled|experienced|good at) /g;
const UNSUPPORTED_SHARE = / (less than|under|below|at most|up to|maximum|max) \d{1,3} ?(%|percent) | (?!100)\d{1,3} ?(%|percent) (booked|busy) /;
const DURATION = /(?<= )(?:for |(?:in |over |during )?(?:the )?next )(?:at least |about )?(\d{1,3}|an?|two|three|four|five|six) (days?|weeks?|months?|years?)(?= )/;

const STATUS_PATTERNS: [PeopleStatus, RegExp][] = [
  ['overbooked', /(?<= )(overbooked|over booked|overloaded|double booked|over capacity|too busy)(?= )/g],
  ['booked', /(?<= )((100% |fully |completely )?(booked|busy)( up)?|unavailable|no free time)(?= )/g],
  ['away', /(?<= )((on |parental )*(leave|holidays?|vacation|training)|absent|away|absences?)(?= )/g],
];

const TOPIC_PATTERNS: [PersonTopic, RegExp][] = [
  ['goals', /\b(next|goals?|wants?|grow|learn|interested|prefers?|develop)\b/],
  ['languages', /\b(speaks?|languages?)\b/],
  ['location', /\b(where|location|based|lives?|office|city)\b/],
  ['availability', /\b(free|available|availability|booked|busy|capacity|when|calendar|bookings?|schedule|start)\b/],
  ['projects', /\b(projects?|clients?|working|worked|experience|past|history|background)\b/],
  ['skills', /\b(skills?|knows?|good at|tech|stack)\b/],
];

/** Everything recognised in one message, before deciding what kind of question it is. */
interface Parsed {
  text: string;
  personIds: string[];
  from?: string;
  minFree: number;
  status?: PeopleStatus;
  skills: SkillFilter[];
  growthSkills: string[];
  duration?: string;
  clients: string[];
  locations: string[];
  languages: string[];
  seniority: Seniority[];
  practices: Practice[];
  roles: string[];
  roleWords: string[];
  leftover: string[];
}

function prepare(message: string): string {
  const text = normalise(message.replace(/(\S\s+)Go\b(?!\s+(?:to|through|for|with|ahead)\b)/g, '$1golang'));
  return readTopics(text)
    .replace(/ front end /g, ' frontend ')
    .replace(/ back end /g, ' backend ')
    .replace(/ fullstack /g, ' full stack ')
    .replace(/ (frontend|backend|full stack|mobile) engineer(s?) /g, ' $1 developer$2 ')
    .replace(/ software (engineer|developer)(s?) /g, ' developer$2 ');
}

function parseFreeShare(text: string): { minFree: number; rest: string } {
  const read = (pattern: RegExp, toShare: (m: RegExpMatchArray) => number) => {
    const m = text.match(pattern);
    return m && { minFree: Math.min(100, toShare(m)), rest: blank(text, pattern) };
  };
  return (
    read(/(?<= )(\d{1,3}) ?(%|percent)(?= )/, (m) => Number(m[1])) ??
    read(/(?<= )([1-5]) days? (?:a|per) week(?= )/, (m) => (Number(m[1]) / WORKING_DAYS) * 100) ??
    read(/(?<= )(half time|part time)(?= )/, () => 50) ??
    read(/(?<= )(full time|fully (?:free|available)|completely (?:free|available))(?= )/, () => 100) ?? {
      minFree: / (free|available|availability|capacity) /.test(text) ? ANY_FREE_TIME : 0,
      rest: text,
    }
  );
}

function parseStatus(text: string): { status?: PeopleStatus; rest: string } {
  const hit = STATUS_PATTERNS.find(([, pattern]) => text.search(pattern) >= 0);
  return hit ? { status: hit[0], rest: blank(text, hit[1]) } : { rest: text };
}

/** "expert in React and strong Figma": each skill takes the closest level word before it, else the first one after. */
function withLevels(skills: TermMatch[], text: string): SkillFilter[] {
  const levels = [...text.matchAll(/[a-z]+/g)]
    .filter((m) => Object.hasOwn(LEVEL_WORDS, m[0]))
    .map((m) => ({ index: m.index, level: LEVEL_WORDS[m[0]] }));
  return uniqueValues(skills).map((name) => {
    const at = skills.find((s) => s.value === name)!.index;
    const before = levels.filter((l) => l.index < at).at(-1);
    return { name, minLevel: (before ?? levels[0])?.level ?? 0 };
  });
}

const lastIndexBefore = (text: string, pattern: RegExp, at: number) =>
  Math.max(-1, ...[...text.matchAll(pattern)].map((m) => m.index).filter((i) => i < at));

/** "knows React and wants to learn Rust": the closest wording before a skill decides which one it is. */
function isGrowthSkill(skill: TermMatch, text: string): boolean {
  return lastIndexBefore(text, GROWTH, skill.index) > lastIndexBefore(text, HAS_SKILL, skill.index);
}

function parse(message: string, dir: Directory): Parsed {
  const text = prepare(message);
  const people = extractPeople(text, dir.consultants);
  const date = parseStartDate(people.rest);
  const duration = date.rest.match(DURATION)?.[0];
  const status = parseStatus(blank(date.rest, DURATION));
  const free = parseFreeShare(status.rest);
  const clients = extractTerms(free.rest, dir.clients);
  const roles = extractTerms(clients.rest, dir.roles);
  const skills = extractTerms(roles.rest, dir.skills);
  const locations = extractTerms(skills.rest, dir.locations);
  const languages = extractTerms(locations.rest, dir.languages);
  const seniority = extractTerms(languages.rest, SENIORITY_TERMS);
  const roleWords = extractTerms(seniority.rest, ROLE_WORD_TERMS);
  const practices = extractTerms(roleWords.rest, PRACTICE_TERMS);

  return {
    text,
    personIds: people.ids,
    from: date.from,
    minFree: status.status ? 0 : free.minFree,
    status: status.status,
    duration,
    skills: withLevels(skills.matches.filter((s) => !isGrowthSkill(s, skills.rest)), skills.rest),
    growthSkills: uniqueValues(skills.matches.filter((s) => isGrowthSkill(s, skills.rest))),
    clients: uniqueValues(clients.matches),
    locations: uniqueValues(locations.matches),
    languages: uniqueValues(languages.matches),
    seniority: uniqueValues(seniority.matches) as Seniority[],
    practices: uniqueValues(practices.matches) as Practice[],
    roles: uniqueValues(roles.matches),
    roleWords: uniqueValues(roleWords.matches),
    leftover: Array.from(new Set(remainingWords(practices.rest))).filter(
      (w) => w.length > 1 && !IGNORED_WORDS.has(w) && !Object.hasOwn(LEVEL_WORDS, w),
    ),
  };
}

function toCriteria(p: Parsed, keywords: string[]): SearchCriteria {
  // "Who is booked on Aurora?" asks about the client, not about being fully booked.
  const status = p.status === 'booked' && p.clients.length ? undefined : p.status;
  const needsFreeTime = p.from && !status && !p.minFree && !p.clients.length;
  return {
    filters: {
      ...DEFAULT_FILTERS,
      q: normalise([...p.roles, ...p.roleWords].join(' ')).trim(),
      practice: p.practices[0] ?? '',
      seniority: p.seniority,
      skills: p.skills,
      locations: p.locations,
      languages: p.languages,
      minFree: needsFreeTime ? ANY_FREE_TIME : p.minFree,
      from: p.from ?? DEFAULT_FILTERS.from,
    },
    wantsToGrow: p.growthSkills,
    clients: p.clients,
    keywords,
    status,
  };
}

export function isEmptyCriteria(c: SearchCriteria): boolean {
  const f = c.filters;
  const lists = [f.seniority, f.skills, f.locations, f.languages, c.wantsToGrow, c.clients, c.keywords];
  return !f.q && !f.practice && !f.minFree && !c.status && lists.every((l) => l.length === 0);
}

const union = (a: string[], b: string[]) => Array.from(new Set([...a, ...b]));

/** A follow-up narrows the last search: new single values replace old ones, skills and languages add up. */
function refine(prev: SearchCriteria, next: SearchCriteria, from?: string): SearchCriteria {
  const a = prev.filters;
  const b = next.filters;
  const newRole = Boolean(b.q || b.practice);
  const newSkillNames = b.skills.map((s) => s.name);
  return {
    filters: {
      ...a,
      q: newRole ? b.q : a.q,
      practice: newRole ? b.practice : a.practice,
      seniority: b.seniority.length ? b.seniority : a.seniority,
      skills: [...a.skills.filter((s) => !newSkillNames.includes(s.name)), ...b.skills],
      locations: b.locations.length ? b.locations : a.locations,
      languages: union(a.languages, b.languages),
      minFree: next.status ? 0 : b.minFree || a.minFree,
      from: from ?? a.from,
    },
    wantsToGrow: union(prev.wantsToGrow, next.wantsToGrow),
    clients: union(prev.clients, next.clients),
    keywords: union(prev.keywords, next.keywords),
    status: next.status ?? (b.minFree ? undefined : prev.status),
  };
}

function detectTopic(p: Parsed): PersonTopic | undefined {
  if (p.skills.length) return 'skillCheck';
  if (p.growthSkills.length) return 'goals';
  if (p.languages.length) return 'languages';
  if (p.status === 'overbooked') return 'overbooked';
  if (p.status || p.minFree || p.from) return 'availability';
  return TOPIC_PATTERNS.find(([, pattern]) => pattern.test(p.text))?.[0];
}

function smallTalk(text: string): Question | null {
  if (GREETING.test(text)) return { kind: 'help' };
  if (THANKS.test(text)) return { kind: 'thanks' };
  if (RESET.test(text)) return { kind: 'reset' };
  if (EDIT.test(text)) return { kind: 'edit' };
  return null;
}

function personQuestion(p: Parsed, personId: string, topic: PersonTopic): Question {
  return { kind: 'person', personId, topic, skills: p.skills, languages: p.languages, from: p.from };
}

/** Who a message is about when it names nobody: the signed-in user, or the person last discussed. */
function impliedPerson(p: Parsed, criteria: SearchCriteria, context: ChatContext): string | undefined {
  if (ABOUT_ME.test(p.text)) return ME_ID;
  if (!context.personId) return undefined;
  if (/ (which|who|any|some|one) of (them|those|these) /.test(p.text)) return undefined;
  const bareFollowUp = FOLLOW_UP.test(p.text) && isEmptyCriteria({ ...criteria, filters: { ...criteria.filters, minFree: 0 } });
  return ABOUT_THEM.test(p.text) || (bareFollowUp && detectTopic(p)) ? context.personId : undefined;
}

const rolesIn = (p: Parsed) => [...p.roles, ...p.practices];

function searchQuestion(p: Parsed, criteria: SearchCriteria, context: ChatContext): Question {
  const isFollowUp = FOLLOW_UP.test(p.text) || ABOUT_THEM.test(p.text);
  if (ADVISE.test(p.text) || CHALLENGE.test(p.text)) {
    const own = isEmptyCriteria(criteria) ? undefined : criteria;
    const refined = own && isFollowUp && context.criteria ? refine(context.criteria, own, p.from) : own;
    return { kind: CHALLENGE.test(p.text) ? 'challenge' : 'advise', criteria: refined ?? context.criteria };
  }
  const wantedRoles = rolesIn(p);
  if (wantedRoles.length > 1) return { kind: 'onePracticeOnly', found: wantedRoles };
  if (isEmptyCriteria(criteria) && ABOUT_THEM.test(p.text) && context.criteria) return { kind: 'whichPerson' };
  if (isEmptyCriteria(criteria) && !EVERYONE.test(p.text)) return { kind: 'unknown' };
  return {
    kind: 'search',
    criteria: isFollowUp && context.criteria ? refine(context.criteria, criteria, p.from) : criteria,
  };
}

function decide(p: Parsed, criteria: SearchCriteria, context: ChatContext): Question {
  if (p.from && dayOffset(p.from) > LAST_START_DAY) return { kind: 'outOfRange', from: p.from };
  if (EXCLUSION.test(p.text)) return { kind: 'exclusion' };

  if (UNSUPPORTED_SHARE.test(p.text)) return { kind: 'shareComparison' };

  if (p.personIds.length > 1) return { kind: 'compare', personIds: p.personIds, from: p.from };
  const named = p.personIds[0];
  const personId = named ?? impliedPerson(p, criteria, context);
  if (!personId) return searchQuestion(p, criteria, context);
  if (ALTERNATIVE.test(p.text)) return { kind: 'similar', personId, criteria };

  const inherited = named && FOLLOW_UP.test(p.text) ? context.topic : undefined;
  return personQuestion(p, personId, detectTopic(p) ?? inherited ?? 'summary');
}

const PRACTICE_ROLE: Record<string, string> = { Design: 'Designer', Development: 'Developer', Data: 'Data specialist' };

/**
 * "A senior designer and a React developer from February": one search per role.
 * Pieces without a role ("and TypeScript") belong to the role before them; dates and places apply to everyone.
 */
function teamRoles(message: string, whole: Parsed, dir: Directory): TeamRole[] {
  const pieces = message.split(/,|\+|&|\band\b|\bplus\b/i).filter((piece) => piece.trim());
  const perRole = pieces.reduce<string[]>((groups, piece) => {
    const startsRole = rolesIn(parse(piece, dir)).length > 0;
    if (startsRole || !groups.length) return [...groups, piece];
    return [...groups.slice(0, -1), `${groups.at(-1)} and ${piece}`];
  }, []);
  const parsed = perRole.map((text) => parse(text, dir)).filter((p) => rolesIn(p).length === 1);
  return parsed.map((p) => {
    const shared = { ...p, from: whole.from, minFree: whole.minFree || ANY_FREE_TIME, locations: whole.locations, status: undefined };
    const skills = p.skills.map((s) => s.name).join(', ');
    const [title] = rolesIn(p);
    const role = [p.seniority.join(' or '), PRACTICE_ROLE[title] ?? title].filter(Boolean).join(' ');
    return { label: skills ? `${role} with ${skills}` : role, criteria: toCriteria(shared, []) };
  });
}

/** Work out what a message asks for. Words it can't use are returned, never silently dropped. */
export function interpret(message: string, dir: Directory, context: ChatContext): Interpretation {
  const p = parse(message, dir);
  const talk = smallTalk(p.text);
  if (talk) return { question: talk, unrecognised: [] };

  const isKeyword = (w: string) => w.length > 3 && dir.consultants.some((c) => sectionsMentioning(c, w).length > 0);
  const keywords = p.leftover.filter(isKeyword);
  const decided = decide(p, toCriteria(p, keywords), context);
  const roles = decided.kind === 'onePracticeOnly' ? teamRoles(message, p, dir) : [];
  const question: Question = roles.length > 1 ? { kind: 'team', roles, keywords } : decided;
  const answersPeople = ['search', 'team', 'advise', 'challenge', 'similar', 'person', 'compare'].includes(question.kind);
  if (!answersPeople) return { question, unrecognised: [] };
  return { question, unrecognised: p.leftover.filter((w) => !keywords.includes(w)), duration: p.duration, readings: topicNotes(normalise(message)) };
}
