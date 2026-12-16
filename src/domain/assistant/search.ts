import { projectById } from '../talent/mock';
import { LEVEL_LABELS } from '../talent/skillLevels';
import type { Consultant } from '../talent/types';
import { AVAILABILITY_WINDOW_DAYS, absencesFor, assignmentsFor, dailyLoad, freeShare } from '../availability/availability';
import { dateAtOffset, dayOffset, formatMonthYear, formatRange, formatShort } from '../../shared/lib/dates';
import { DEFAULT_FILTERS, applyFilters } from '../people/filters';
import { sectionsMentioning } from './directory';
import { joinList } from './text';
import type { PersonResult, SearchCriteria } from './types';

const FULL_TIME = 100;

function wantsToGrow(c: Consultant, skills: string[]): boolean {
  return skills.every((s) => c.goals.skillsToGrow.includes(s));
}

/** The start date when a client question is about bookings in a period: "who is on Aurora in March?" */
export function bookedFrom({ clients, filters, status }: SearchCriteria): string | undefined {
  const isDated = filters.from !== DEFAULT_FILTERS.from;
  return clients.length && isDated && !filters.minFree && !status ? filters.from : undefined;
}

/** How someone knows a client: current and upcoming bookings first, then past projects. */
function clientHistory(c: Consultant, client: string, from?: string): string[] {
  const firstDay = from ? dayOffset(from) : 0;
  const lastDay = from ? firstDay + AVAILABILITY_WINDOW_DAYS - 1 : Infinity;
  const booked = assignmentsFor(c.id)
    .filter((a) => projectById(a.projectId)?.client === client && dayOffset(a.end) >= firstDay && dayOffset(a.start) <= lastDay)
    .map((a) => {
      const name = projectById(a.projectId)!.name;
      return `${name}, ${a.allocation}%${a.status === 'tentative' ? ' tentative' : ''}, ${formatRange(a.start, a.end)}`;
    });
  if (from) return booked;
  const past = c.pastProjects
    .filter((p) => p.client === client)
    .map((p) => `${p.name}, until ${formatMonthYear(p.end)}`);
  return [...booked, ...past];
}

export function firstOverbookedDay(id: string, fromDay: number): number {
  return dailyLoad(id).booked.findIndex((b, day) => day >= fromDay && b > FULL_TIME);
}

/** All coming absences, or only those within 4 weeks of a start date if one was asked for. */
function comingAbsences(id: string, fromISO: string) {
  const isDated = fromISO !== DEFAULT_FILTERS.from;
  const lastDay = dayOffset(fromISO) + AVAILABILITY_WINDOW_DAYS - 1;
  return absencesFor(id).filter((a) => a.end >= fromISO && (!isDated || dayOffset(a.start) <= lastDay));
}

function levelIn(c: Consultant, skill: string): number {
  return c.skills.find((s) => s.name === skill)?.level ?? 0;
}

function skillReason(c: Consultant, { filters }: SearchCriteria): string {
  return c.skills
    .filter((s) => filters.skills.some((wanted) => wanted.name === s.name))
    .map((s) => `${s.name}: ${LEVEL_LABELS[s.level]}`)
    .join(', ');
}

/** Strongest first when skills are all that was asked; with availability, the soonest free stay first. */
function inUsefulOrder(people: Consultant[], { filters }: SearchCriteria): Consultant[] {
  if (filters.minFree || !filters.skills.length) return people;
  const total = (c: Consultant) => filters.skills.reduce((sum, s) => sum + levelIn(c, s.name), 0);
  return [...people].sort((a, b) => total(b) - total(a));
}

function matchesStatus(c: Consultant, { status, filters }: SearchCriteria): boolean {
  if (status === 'overbooked') return firstOverbookedDay(c.id, dayOffset(filters.from)) >= 0;
  if (status === 'booked') return freeShare(c.id, dayOffset(filters.from)) === 0;
  if (status === 'away') return comingAbsences(c.id, filters.from).length > 0;
  return true;
}

function statusReason(c: Consultant, { status, filters }: SearchCriteria): string {
  if (status === 'overbooked') {
    const day = firstOverbookedDay(c.id, dayOffset(filters.from));
    const when = day === 0 ? 'now' : `from ${formatShort(dateAtOffset(day))}`;
    return `${dailyLoad(c.id).booked[day]}% booked ${when}`;
  }
  if (status === 'away') {
    return comingAbsences(c.id, filters.from)
      .map((a) => `${a.type} ${formatRange(a.start, a.end)}`)
      .join(', ');
  }
  return '';
}

function reasonFor(c: Consultant, criteria: SearchCriteria): string | undefined {
  const reasons = [
    skillReason(c, criteria),
    ...criteria.clients.map((client) => clientHistory(c, client, bookedFrom(criteria)).join(' · ')),
    ...criteria.keywords.map((k) => `“${k}” in ${joinList(sectionsMentioning(c, k))}`),
    criteria.wantsToGrow.length > 0 ? `Wants to grow in ${joinList(criteria.wantsToGrow)}` : '',
    statusReason(c, criteria),
  ];
  return reasons.filter(Boolean).join(' · ') || undefined;
}

export function findPeople(consultants: Consultant[], criteria: SearchCriteria): PersonResult[] {
  const matches = applyFilters(consultants, criteria.filters)
    .filter((c) => wantsToGrow(c, criteria.wantsToGrow))
    .filter((c) => criteria.clients.every((client) => clientHistory(c, client, bookedFrom(criteria)).length > 0))
    .filter((c) => criteria.keywords.every((k) => sectionsMentioning(c, k).length > 0))
    .filter((c) => matchesStatus(c, criteria));
  return inUsefulOrder(matches, criteria).map((c) => ({ id: c.id, reason: reasonFor(c, criteria) }));
}

/** True if the People page filters can show exactly the same list. */
export function fitsPeopleFilters(c: SearchCriteria): boolean {
  return !c.status && [c.wantsToGrow, c.clients, c.keywords].every((l) => l.length === 0);
}

interface Overlap {
  id: string;
  shared: string[];
  score: number;
}

function overlapWith(target: Consultant, c: Consultant): Overlap {
  const shared = target.skills.flatMap((wanted) => {
    const own = c.skills.find((s) => s.name === wanted.name);
    return own ? [{ name: wanted.name, score: Math.min(own.level, wanted.level) }] : [];
  });
  return { id: c.id, shared: shared.map((s) => s.name), score: shared.reduce((sum, s) => sum + s.score, 0) };
}

/** People who share the most skill with someone, counted up to the level that person has. */
export function findSimilar(consultants: Consultant[], target: Consultant, criteria: SearchCriteria): PersonResult[] {
  const allowed = new Set(findPeople(consultants, criteria).map((p) => p.id));
  return consultants
    .filter((c) => c.id !== target.id && allowed.has(c.id))
    .map((c) => overlapWith(target, c))
    .filter((o) => o.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((o) => ({ id: o.id, reason: `Shares ${joinList(o.shared)}` }));
}

