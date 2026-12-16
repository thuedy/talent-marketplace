import type { Consultant } from '../talent/types';
import { blank, normalise } from './text';

export interface NameMatch {
  ids: string[];
  rest: string;
}

/** People named in full, or by first or last name. A shared first name returns everyone who has it. */
export function extractPeople(text: string, consultants: Consultant[]): NameMatch {
  const start: NameMatch = { ids: [], rest: text };
  const byFullName = consultants.reduce<NameMatch>((acc, c) => {
    const pattern = new RegExp(`(?<= )${normalise(c.name).trim()}(?= )`, 'g');
    return pattern.test(acc.rest) ? { ids: [...acc.ids, c.id], rest: blank(acc.rest, pattern) } : acc;
  }, start);

  const nameParts = consultants.flatMap((c) => normalise(c.name).trim().split(' ').map((part) => ({ part, id: c.id })));
  const hits = nameParts.filter(({ part }) => byFullName.rest.includes(` ${part} `));
  return {
    ids: Array.from(new Set([...byFullName.ids, ...hits.map((h) => h.id)])),
    rest: hits.reduce((rest, { part }) => blank(rest, new RegExp(`(?<= )${part}(?= )`, 'g')), byFullName.rest),
  };
}

export function firstName(c: Consultant): string {
  return c.name.split(' ')[0];
}
