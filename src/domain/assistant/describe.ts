import { LEVEL_LABELS } from '../talent/skillLevels';
import type { SkillLevel } from '../talent/types';
import { formatShort } from '../../shared/lib/dates';
import { DEFAULT_FILTERS, type SkillFilter } from '../people/filters';
import { joinList } from './text';
import { bookedFrom } from './search';
import type { PeopleStatus, SearchCriteria } from './types';

const STATUS_TEXT: Record<PeopleStatus, string> = {
  overbooked: 'overbooked at some point in the next 6 months',
  booked: 'with no free time',
  away: 'with leave or training',
};

export function fromText(iso: string): string {
  return iso === DEFAULT_FILTERS.from ? 'today' : formatShort(iso);
}

function skillText({ name, minLevel }: SkillFilter): string {
  if (!minLevel) return name;
  return `${name} (${LEVEL_LABELS[minLevel as SkillLevel]}${minLevel < 4 ? ' or above' : ''})`;
}

function statusText(c: SearchCriteria): string {
  if (!c.status) return '';
  const hasDate = c.filters.from !== DEFAULT_FILTERS.from;
  if (c.status === 'booked') return `${STATUS_TEXT.booked} in the 4 weeks from ${fromText(c.filters.from)}`;
  if (c.status === 'away' && hasDate) return `${STATUS_TEXT.away} in the 4 weeks from ${fromText(c.filters.from)}`;
  return hasDate ? `${STATUS_TEXT[c.status]}, from ${fromText(c.filters.from)}` : STATUS_TEXT[c.status];
}

/** Says back how the question was understood, e.g. "Senior, Design, with Figma, in Helsinki". */
export function describeCriteria(c: SearchCriteria): string {
  const f = c.filters;
  const parts = [
    f.seniority.join(' or '),
    f.practice,
    f.q && `matching “${f.q}”`,
    f.skills.length > 0 && `with ${joinList(f.skills.map(skillText))}`,
    c.wantsToGrow.length > 0 && `wanting to grow in ${joinList(c.wantsToGrow)}`,
    c.clients.length > 0 && `${bookedFrom(c) ? `booked in the 4 weeks from ${fromText(f.from)} with` : 'with current or past work for'} ${joinList(c.clients)}`,
    c.keywords.length > 0 && `mentioning ${joinList(c.keywords.map((k) => `“${k}”`))}`,
    f.locations.length > 0 && `in ${f.locations.join(' or ')}`,
    f.languages.length > 0 && `speaking ${joinList(f.languages)}`,
    f.minFree > 0 && `at least ${f.minFree}% free for 4 weeks from ${fromText(f.from)}`,
    statusText(c),
  ];
  return parts.filter(Boolean).join(', ') || 'everyone';
}
