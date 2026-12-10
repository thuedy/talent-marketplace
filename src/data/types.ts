export type Practice = 'Design' | 'Development' | 'Data';
export type Seniority = 'Junior' | 'Mid' | 'Senior';
export type SkillLevel = 1 | 2 | 3 | 4;

export const PRACTICES: Practice[] = ['Design', 'Development', 'Data'];
export const SENIORITIES: Seniority[] = ['Junior', 'Mid', 'Senior'];

export const LEVEL_LABELS: Record<SkillLevel, string> = {
  1: 'Basic',
  2: 'Working',
  3: 'Strong',
  4: 'Expert',
};

export const LEVEL_DESCRIPTIONS: Record<SkillLevel, string> = {
  1: 'Has used it, still needs guidance',
  2: 'Can work on it independently',
  3: 'Can lead the work and coach others',
  4: 'Go-to person in the company',
};

/** "Strong – Can lead the work and coach others": used wherever a skill level is explained. */
export function levelTooltip(level: SkillLevel): string {
  return `${LEVEL_LABELS[level]} – ${LEVEL_DESCRIPTIONS[level]}`;
}

export interface Skill {
  name: string;
  level: SkillLevel;
}

export interface DevelopmentGoals {
  skillsToGrow: string[];
  preferredNextProject: string;
  note?: string;
}

export interface PastProject {
  name: string;
  client: string;
  role: string;
  start: string; // ISO date
  end: string; // ISO date
  summary: string;
  skills?: string[]; // skills used on the project
}

export interface Consultant {
  id: string;
  name: string;
  role: string;
  seniority: Seniority;
  practice: Practice;
  location: string;
  languages: string[];
  skills: Skill[];
  /** Free text in the consultant's own words: background, experience, preferences. */
  about?: string;
  goals: DevelopmentGoals;
  pastProjects: PastProject[];
  lastUpdated: string; // ISO date the profile was last updated
}

export interface Project {
  id: string;
  name: string;
  client: string;
}

export interface Assignment {
  id: string;
  consultantId: string;
  projectId: string;
  allocation: number; // percent of full time
  start: string; // ISO date, inclusive
  end: string; // ISO date, inclusive
  status: 'confirmed' | 'tentative';
}

export type AbsenceType = 'Holiday' | 'Parental leave' | 'Training';

export interface Absence {
  id: string;
  consultantId: string;
  type: AbsenceType;
  start: string;
  end: string;
}
