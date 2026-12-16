const FILLER = '|';

/** Lower case, no accents, no punctuation, padded with spaces so whole words can be matched as " word ". */
export function normalise(text: string): string {
  const plain = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/n['’]t\b/g, ' not')
    .replace(/['’](s|re|m|ve|ll|d)\b/g, ' ')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();
  return ` ${plain} `;
}

export interface Term {
  phrase: string; // normalised, without padding
  value: string;
}

export function toTerm(value: string, phrase = value): Term {
  return { phrase: normalise(phrase).trim(), value };
}

export interface TermMatch {
  value: string;
  index: number;
}

export interface Extraction {
  matches: TermMatch[];
  rest: string;
}

/** Blank out matched text but keep its length, so positions in the sentence stay comparable. */
export function blank(text: string, pattern: RegExp): string {
  return text.replace(pattern, (m) => m.replace(/[^ ]/g, FILLER));
}

/** Find whole-word terms, singular or plural, longest first, and remove them from the text. */
export function extractTerms(text: string, terms: Term[]): Extraction {
  const longestFirst = [...terms].sort((a, b) => b.phrase.length - a.phrase.length);
  const found = longestFirst.reduce<Extraction>(
    (acc, { phrase, value }) => {
      const pattern = new RegExp(`(?<= )${phrase.replace(/s$/, '')}s?(?= )`, 'g');
      const hits = [...acc.rest.matchAll(pattern)];
      if (!hits.length) return acc;
      return {
        matches: [...acc.matches, ...hits.map((h) => ({ value, index: h.index }))],
        rest: blank(acc.rest, pattern),
      };
    },
    { matches: [], rest: text },
  );
  return { ...found, matches: [...found.matches].sort((a, b) => a.index - b.index) };
}

export function uniqueValues(matches: TermMatch[]): string[] {
  return Array.from(new Set(matches.map((m) => m.value)));
}

export function remainingWords(text: string): string[] {
  return text.split(' ').filter((w) => w && !w.includes(FILLER));
}

/** "a", "a and b", "a, b and c" */
export function joinList(items: string[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
