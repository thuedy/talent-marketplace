import { projectById } from '../talent/mock';
import { LEVEL_LABELS } from '../talent/skillLevels';
import { type Consultant, type SkillLevel } from '../talent/types';
import { absencesFor, assignmentsFor, availabilityHeadline, dailyLoad, freeShare, nextFreeSlot } from '../availability/availability';
import { dateAtOffset, dayOffset, formatMonthYear, formatRange, formatShort } from '../../shared/lib/dates';
import type { SkillFilter } from '../people/filters';
import { firstOverbookedDay } from './search';
import { fromText } from './describe';
import { firstName } from './people';
import { joinList } from './text';
import type { PersonTopic } from './types';

interface PersonQuery {
  topic: PersonTopic;
  skills: SkillFilter[];
  languages: string[];
  from?: string;
}

const bullets = (lines: string[]) => lines.map((l) => `• ${l}`).join('\n');

function headline(c: Consultant): string {
  const { main, secondary } = availabilityHeadline(c.id);
  return secondary ? `${main}, then: ${secondary}` : main;
}

function availabilityFrom(c: Consultant, from: string): string {
  const day = dayOffset(from);
  const share = freeShare(c.id, day);
  const window = `the 4 weeks from ${fromText(from)}`;
  if (share > 0) return `${firstName(c)} is ${share}% free for ${window}.`;
  const next = nextFreeSlot(c.id, day);
  const later = next
    ? ` Next free time: ${next.pct}% from ${formatShort(dateAtOffset(next.day))}.`
    : ' There is no free time after that in the 6-month view.';
  return `${firstName(c)} is not free for ${window}.${later}`;
}

function availability(c: Consultant, { from }: PersonQuery): string {
  const main = from ? availabilityFrom(c, from) : `${c.name}: ${headline(c)}.`;
  const leave = absencesFor(c.id)
    .filter((a) => dayOffset(a.end) >= 0)
    .map((a) => `${a.type} ${formatRange(a.start, a.end)}`);
  return leave.length ? `${main}\nAway: ${leave.join(', ')}.` : main;
}

function overbooked(c: Consultant, query: PersonQuery): string {
  const day = firstOverbookedDay(c.id, query.from ? dayOffset(query.from) : 0);
  const since = query.from ? ` from ${fromText(query.from)}` : ' in the next 6 months';
  if (day < 0) return `No, ${firstName(c)} is not overbooked${since}.\n${availability(c, query)}`;
  return `Yes, ${firstName(c)} is ${dailyLoad(c.id).booked[day]}% booked ${day === 0 ? 'now' : `on ${formatShort(dateAtOffset(day))}`}.`;
}

function languages(c: Consultant, query: PersonQuery): string {
  const spoken = `${firstName(c)} speaks ${joinList(c.languages)}`;
  if (!query.languages.length) return `${spoken}.`;
  const missing = query.languages.filter((l) => !c.languages.includes(l));
  return missing.length ? `No, not ${joinList(missing)}. ${spoken}.` : `Yes. ${spoken}.`;
}

function skillCheck(c: Consultant, { skills }: PersonQuery): string {
  return skills
    .map(({ name, minLevel }) => {
      const skill = c.skills.find((s) => s.name === name);
      if (skill && skill.level < minLevel) {
        return `Not quite: ${firstName(c)} has ${name} at level ${skill.level} of 4 (${LEVEL_LABELS[skill.level]}), not ${LEVEL_LABELS[minLevel as SkillLevel]}.`;
      }
      if (skill) return `Yes, ${firstName(c)} has ${name} at level ${skill.level} of 4 (${LEVEL_LABELS[skill.level]}).`;
      const growing = c.goals.skillsToGrow.includes(name) ? ', but wants to grow in it' : '';
      return `${firstName(c)} doesn't list ${name}${growing}.`;
    })
    .join('\n');
}

function skills(c: Consultant): string {
  const strongestFirst = [...c.skills].sort((a, b) => b.level - a.level);
  return `${firstName(c)}'s skills:\n${bullets(strongestFirst.map((s) => `${s.name}: ${LEVEL_LABELS[s.level]}`))}`;
}

function goals(c: Consultant): string {
  const { skillsToGrow, preferredNextProject, note } = c.goals;
  const lines = [
    skillsToGrow.length > 0 && `Wants to grow in ${joinList(skillsToGrow)}`,
    preferredNextProject && `Next project: ${preferredNextProject}`,
    note,
  ].filter((l): l is string => Boolean(l));
  return lines.length ? `${firstName(c)}'s goals:\n${bullets(lines)}` : `${firstName(c)} hasn't added any goals yet.`;
}

function projects(c: Consultant): string {
  const booked = assignmentsFor(c.id)
    .filter((a) => dayOffset(a.end) >= 0)
    .map((a) => {
      const p = projectById(a.projectId);
      const tentative = a.status === 'tentative' ? ' tentative' : '';
      return `${p?.name} (${p?.client}), ${a.allocation}%${tentative}, ${formatRange(a.start, a.end)}`;
    });
  const past = c.pastProjects.map((p) => `${p.name} (${p.client}), ${p.role}, until ${formatMonthYear(p.end)}`);
  return [
    booked.length ? `Booked now or next:\n${bullets(booked)}` : `${firstName(c)} has no bookings now or coming up.`,
    past.length ? `Past projects:\n${bullets(past)}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function summary(c: Consultant): string {
  const top = [...c.skills].sort((a, b) => b.level - a.level).slice(0, 3);
  return [
    `${c.name} is a ${c.seniority.toLowerCase()} ${c.role} in ${c.location}.`,
    `Top skills: ${joinList(top.map((s) => s.name))}.`,
    `Availability: ${headline(c)}.`,
  ].join('\n');
}

const ANSWERS: Record<PersonTopic, (c: Consultant, query: PersonQuery) => string> = {
  summary,
  availability,
  skills,
  skillCheck,
  goals,
  projects,
  overbooked,
  languages,
  location: (c) => `${firstName(c)} is based in ${c.location}.`,
};

export function answerAboutPerson(c: Consultant, query: PersonQuery): string {
  return ANSWERS[query.topic](c, query);
}
