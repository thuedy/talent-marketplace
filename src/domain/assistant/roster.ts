import { projectById } from '../talent/mock';
import { LEVEL_LABELS } from '../talent/skillLevels';
import type { Consultant } from '../talent/types';
import { absencesFor, assignmentsFor, availabilityHeadline, freeShare } from '../availability/availability';
import { dateAtOffset, toISO } from '../../shared/lib/dates';
import { LAST_START_DAY } from './interpret';

interface FreeRange {
  from: string;
  to: string;
  freePercent: number;
}

/** Start dates grouped by how free the person is for the 4 weeks that follow. */
export function freeByStartDate(consultantId: string): FreeRange[] {
  const days = Array.from({ length: LAST_START_DAY + 1 }, (_, day) => ({
    date: toISO(dateAtOffset(day)),
    freePercent: freeShare(consultantId, day),
  }));
  return days.reduce<FreeRange[]>((ranges, { date, freePercent }) => {
    const last = ranges.at(-1);
    return last?.freePercent === freePercent
      ? [...ranges.slice(0, -1), { ...last, to: date }]
      : [...ranges, { from: date, to: date, freePercent }];
  }, []);
}

function describePerson(c: Consultant) {
  const { id, name, role, seniority, practice, location, languages, about, goals, pastProjects, lastUpdated } = c;
  return {
    id, name, role, seniority, practice, location, languages, about, goals, pastProjects,
    profileUpdated: lastUpdated,
    skills: c.skills.map((s) => `${s.name}: ${LEVEL_LABELS[s.level]}`),
    statusToday: availabilityHeadline(id).main,
    freeByStartDate: freeByStartDate(id),
    bookings: assignmentsFor(id).map(({ projectId, allocation, start, end, status }) => {
      const project = projectById(projectId);
      return { project: project?.name, client: project?.client, allocation, start, end, status };
    }),
    absences: absencesFor(id).map(({ type, start, end }) => ({ type, start, end })),
  };
}

/** Everything the language model may know about people. */
export function buildRoster(consultants: Consultant[]): string {
  return JSON.stringify(consultants.map(describePerson));
}
