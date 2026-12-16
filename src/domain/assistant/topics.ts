/** Broad needs that aren't a skill or role in the profiles, read as the closest thing that is. */
interface Topic {
  pattern: RegExp;
  readAs: string;
  note?: string;
}

/** "Wants to learn backend development" is about a goal, so it must not turn into a search for backend developers. */
const NOT_A_GOAL = '(?<! (?:learn|learning|grow|growing|improve|interested)\\b.*)';
const work = (phrase: string) => new RegExp(`${NOT_A_GOAL} ${phrase} `, 'g');

const TOPICS: Topic[] = [
  { pattern: / design (support|help) /g, readAs: 'designer', note: 'I read “design support” as anyone in the Design practice.' },
  {
    pattern: / (agentic ai|ai agents?|generative ai|gen ?ai|llms?|ai) /g,
    readAs: 'machine learning',
    note: 'Nobody lists AI agents as a skill, so I looked for the closest one: machine learning.',
  },
  {
    pattern: / tech(nical)? leads? /g,
    readAs: 'senior developer',
    note: 'Nobody has “tech lead” as a role, so I looked at senior developers. Ask them about their experience of leading a team.',
  },
  { pattern: work('frontend development'), readAs: 'frontend developer' },
  { pattern: work('backend development'), readAs: 'backend developer' },
  { pattern: work('mobile (?:apps?|development)'), readAs: 'mobile developer' },
  { pattern: work('cloud and devops'), readAs: 'cloud engineer' },
  { pattern: work('data engineering'), readAs: 'data engineer' },
];

export function readTopics(text: string): string {
  return TOPICS.reduce((acc, { pattern, readAs }) => acc.replace(pattern, ` ${readAs} `), text);
}

export function topicNotes(text: string): string[] {
  return TOPICS.flatMap(({ pattern, note }) => (note && text.search(pattern) >= 0 ? [note] : []));
}
