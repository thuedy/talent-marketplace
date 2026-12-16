import type { Filters, SkillFilter } from '../people/filters';

export type PeopleStatus = 'overbooked' | 'booked' | 'away';

export interface SearchCriteria {
  filters: Filters;
  wantsToGrow: string[];
  clients: string[];
  keywords: string[]; // free text found in profiles, e.g. "healthcare"
  status?: PeopleStatus;
}

export type PersonTopic =
  | 'summary'
  | 'availability'
  | 'overbooked'
  | 'skills'
  | 'skillCheck'
  | 'goals'
  | 'projects'
  | 'languages'
  | 'location';

export interface TeamRole {
  label: string;
  criteria: SearchCriteria;
}

/** A changed version of a search, offered as a button. */
export interface Alternative {
  label: string;
  criteria: SearchCriteria;
}

export type Question =
  | { kind: 'search'; criteria: SearchCriteria }
  | { kind: 'person'; personId: string; topic: PersonTopic; skills: SkillFilter[]; languages: string[]; from?: string }
  | { kind: 'compare'; personIds: string[]; from?: string }
  | { kind: 'similar'; personId: string; criteria: SearchCriteria }
  | { kind: 'team'; roles: TeamRole[]; keywords: string[] }
  | { kind: 'advise'; criteria?: SearchCriteria }
  | { kind: 'challenge'; criteria?: SearchCriteria }
  | { kind: 'outOfRange'; from: string }
  | { kind: 'onePracticeOnly'; found: string[] }
  | { kind: 'exclusion' }
  | { kind: 'shareComparison' }
  | { kind: 'whichPerson' }
  | { kind: 'edit' }
  | { kind: 'reset' }
  | { kind: 'thanks' }
  | { kind: 'help' }
  | { kind: 'unknown' };

export interface Interpretation {
  question: Question;
  unrecognised: string[];
  readings?: string[]; // broad needs and what they were read as
  duration?: string; // asked for, but availability is always checked over 4 weeks
}

/** What the conversation is about, so follow-ups like "only in Helsinki" or "what are their skills?" work. */
export interface ChatContext {
  personId?: string;
  topic?: PersonTopic;
  criteria?: SearchCriteria;
}

export interface PersonResult {
  id: string;
  reason?: string;
}

export interface Reply {
  text: string;
  people: PersonResult[];
  notes: string[];
  ideas: string[]; // challenges and suggestions nobody asked for
  alternatives: Alternative[];
  action?: { label: string; to: string };
  suggestions: string[];
  context: ChatContext;
}

export interface Exchange {
  id: number;
  question: string;
  reply?: Reply; // missing while the answer is on its way
}
