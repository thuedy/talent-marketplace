export type Practice = 'Design' | 'Development' | 'Data';
export type Seniority = 'Junior' | 'Mid' | 'Senior';
export type SkillLevel = 1 | 2 | 3 | 4;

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
