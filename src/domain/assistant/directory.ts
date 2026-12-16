import { SKILL_CATALOG, assignments, projectById, projects } from '../talent/mock';
import type { Consultant, Practice, Seniority } from '../talent/types';
import { normalise, toTerm, type Term } from './text';

/** Everything the assistant can recognise by name, taken from the live profiles. */
export interface Directory {
  consultants: Consultant[];
  skills: Term[];
  locations: Term[];
  languages: Term[];
  roles: Term[];
  clients: Term[];
}

const SKILL_ALIASES: [alias: string, skill: string][] = [
  ['ts', 'TypeScript'],
  ['node', 'Node.js'],
  ['nextjs', 'Next.js'],
  ['postgres', 'PostgreSQL'],
  ['k8s', 'Kubernetes'],
  ['ux', 'UX design'],
  ['ui', 'UI design'],
  ['ml', 'Machine learning'],
  ['a11y', 'Accessibility'],
  ['data visualization', 'Data visualisation'],
  ['data viz', 'Data visualisation'],
  ['data modeling', 'Data modelling'],
  ['facilitation', 'Workshop facilitation'],
  ['golang', 'Go'],
];

export const PRACTICE_TERMS: Term[] = (
  [
    ['Design', 'designer'],
    ['Design', 'design'],
    ['Development', 'developer'],
    ['Development', 'development'],
    ['Development', 'dev'],
    ['Development', 'programmer'],
    ['Data', 'data'],
  ] satisfies [Practice, string][]
).map(([value, phrase]) => toTerm(value, phrase));

export const SENIORITY_TERMS: Term[] = (
  [
    ['Junior', 'junior'],
    ['Mid', 'mid level'],
    ['Mid', 'mid'],
    ['Senior', 'senior'],
  ] satisfies [Seniority, string][]
).map(([value, phrase]) => toTerm(value, phrase));

export const ROLE_WORD_TERMS: Term[] = ['frontend', 'backend', 'full stack', 'mobile', 'cloud', 'engineer', 'analyst', 'scientist'].map(
  (w) => toTerm(w),
);

const unique = (values: string[]) => Array.from(new Set(values));

function skillTerms(consultants: Consultant[]): Term[] {
  const names = unique([
    ...SKILL_CATALOG,
    ...consultants.flatMap((c) => [...c.skills.map((s) => s.name), ...c.goals.skillsToGrow]),
  ]);
  const aliases = SKILL_ALIASES.filter(([, skill]) => names.includes(skill)).map(([alias, skill]) => toTerm(skill, alias));
  // "Go" is also an everyday word: interpret.ts turns the language into "golang" first.
  return [...names.filter((n) => n !== 'Go').map((n) => toTerm(n)), ...aliases];
}

function clientTerms(consultants: Consultant[]): Term[] {
  const current = projects.map((p) => p.client);
  const past = consultants.flatMap((c) => c.pastProjects.map((p) => p.client));
  // Current clients are also known by their first word: "Aurora" for Aurora Bank.
  return [...unique([...current, ...past]).map((n) => toTerm(n)), ...unique(current).map((n) => toTerm(n, n.split(' ')[0]))];
}

export function buildDirectory(consultants: Consultant[]): Directory {
  return {
    consultants,
    skills: skillTerms(consultants),
    locations: unique(consultants.map((c) => c.location)).map((n) => toTerm(n)),
    languages: unique(consultants.flatMap((c) => c.languages)).map((n) => toTerm(n)),
    roles: unique(consultants.map((c) => c.role)).map((n) => toTerm(n)),
    clients: clientTerms(consultants),
  };
}

export interface ProfileSection {
  label: string;
  text: string;
}

/** The free-text parts of a profile, labelled so an answer can say where a keyword was found. */
export function profileSections(c: Consultant): ProfileSection[] {
  const current = assignments
    .filter((a) => a.consultantId === c.id)
    .map((a) => projectById(a.projectId))
    .map((p) => (p ? `${p.name} ${p.client}` : ''));
  const past = c.pastProjects.map((p) => `${p.name} ${p.client} ${p.summary}`);
  return [
    { label: 'about me', text: normalise(c.about ?? '') },
    { label: 'past projects', text: normalise(past.join(' ')) },
    { label: 'bookings', text: normalise(current.join(' ')) },
    { label: 'goals', text: normalise(`${c.goals.preferredNextProject} ${c.goals.note ?? ''}`) },
  ];
}

export function sectionsMentioning(c: Consultant, keyword: string): string[] {
  return profileSections(c)
    .filter((s) => s.text.includes(` ${keyword}`))
    .map((s) => s.label);
}
