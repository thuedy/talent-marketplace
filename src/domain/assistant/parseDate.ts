import { TODAY, addDays, addMonths, toISO } from '../../shared/lib/dates';
import { blank } from './text';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH =
  '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const LEAD = '(?:(?:starting|from|in|by|on|at|since|of) )*(?:the )?(?:(?:start|beginning) of )?';
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const COUNT = `(\\d{1,3}|an?|${NUMBER_WORDS.join('|')})`;

export interface ParsedDate {
  from?: string; // ISO date
  rest: string;
}

function toCount(word: string): number {
  if (/^\d+$/.test(word)) return Number(word);
  return Math.max(1, NUMBER_WORDS.indexOf(word));
}

/** A day and month without a year means the next time that date comes around. */
function upcoming(day: number, monthName: string, year?: string): Date | null {
  const month = MONTHS.indexOf(monthName.slice(0, 3));
  const inYear = (y: number) => new Date(y, month, day);
  const date = year ? inYear(Number(year)) : inYear(TODAY.getFullYear());
  if (date.getMonth() !== month) return null;
  return !year && date < TODAY ? inYear(TODAY.getFullYear() + 1) : date;
}

function startOfMonth(monthName: string, year?: string): Date | null {
  const month = MONTHS.indexOf(monthName.slice(0, 3));
  const isCurrent = month === TODAY.getMonth() && (!year || Number(year) === TODAY.getFullYear());
  return isCurrent ? TODAY : upcoming(1, monthName, year);
}

function nextMonday(): Date {
  return addDays(TODAY, ((8 - TODAY.getDay()) % 7) || 7);
}

function inUnits(count: number, unit: string): Date {
  if (unit.startsWith('month')) return addMonths(TODAY, count);
  return addDays(TODAY, unit.startsWith('week') ? count * 7 : count);
}

interface Rule {
  pattern: RegExp;
  read: (m: RegExpMatchArray) => Date | null;
}

const RULES: Rule[] = [
  { pattern: /(?:from |on )?\b(20\d\d) (\d\d) (\d\d)(?= )/, read: (m) => new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) },
  { pattern: new RegExp(`(?<= )${LEAD}(\\d{1,2})(?:st|nd|rd|th)? (?:of )?${MONTH}(?: (20\\d\\d))?(?= )`), read: (m) => upcoming(Number(m[1]), m[2], m[3]) },
  { pattern: new RegExp(`(?<= )${LEAD}${MONTH} (\\d{1,2})(?:st|nd|rd|th)?(?: (20\\d\\d))?(?= )`), read: (m) => upcoming(Number(m[2]), m[1], m[3]) },
  { pattern: new RegExp(`(?<= )(?:starting |from )?in (?:about )?${COUNT} (days?|weeks?|months?)(?= )`), read: (m) => inUnits(toCount(m[1]), m[2]) },
  { pattern: new RegExp(`(?<= )${COUNT} (days?|weeks?|months?) from (?:now|today)(?= )`), read: (m) => inUnits(toCount(m[1]), m[2]) },
  { pattern: new RegExp(`(?<= )${LEAD}next week(?= )`), read: nextMonday },
  { pattern: new RegExp(`(?<= )${LEAD}next month(?= )`), read: () => new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 1) },
  { pattern: new RegExp(`(?<= )${LEAD}tomorrow(?= )`), read: () => addDays(TODAY, 1) },
  { pattern: new RegExp(`(?<= )${LEAD}(?:right now|now|today|asap|immediately|this week)(?= )`), read: () => TODAY },
  {
    pattern: new RegExp(`(?<= )(?:starting |from |in |by |since )+(?:the )?(?:(?:start|beginning) of )?${MONTH}(?: (20\\d\\d))?(?= )`),
    read: (m) => startOfMonth(m[1], m[2]),
  },
];

/** An end date ("until March") is left in the text: treating it as a start date would flip its meaning. */
const END_DATE = /(?<= )(until|till|before)(?= )/;

/** Find a start date in normalised text, e.g. "from 15 jan", "in 5 weeks", "next month". */
export function parseStartDate(text: string): ParsedDate {
  if (END_DATE.test(text)) return { rest: text };
  for (const { pattern, read } of RULES) {
    const match = text.match(pattern);
    const date = match && read(match);
    if (date) return { from: toISO(date), rest: blank(text, pattern) };
  }
  return { rest: text };
}
