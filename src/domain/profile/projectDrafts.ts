import type { PastProject } from '../talent/types';
import type { AiProjectDraft } from './projectAiContract';

/** A project the AI found, as the person reviews it: months as "YYYY-MM", the way month inputs hold them. */
export interface ProjectDraft extends Omit<AiProjectDraft, 'end'> {
  end: string;
  ongoing: boolean;
}

export type DraftField = 'name' | 'start' | 'end';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

const asMonth = (value: string) => (MONTH.test(value.trim()) ? value.trim() : '');

function uniqueSkills(skills: string[]): string[] {
  const seen = new Set<string>();
  return skills.map((s) => s.trim()).filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()));
}

export function draftFromAi(ai: AiProjectDraft): ProjectDraft {
  const ongoing = ai.end.trim().toLowerCase() === 'present';
  return {
    name: ai.name.trim(),
    client: ai.client.trim(),
    role: ai.role.trim(),
    start: asMonth(ai.start),
    end: ongoing ? '' : asMonth(ai.end),
    ongoing,
    summary: ai.summary.trim(),
    skills: uniqueSkills(ai.skills),
  };
}

const isMonth = (value: string, latest: string) => MONTH.test(value) && value <= latest;

/** Months are compared as "YYYY-MM" text, which sorts like dates. Projects can't start or end after this month. */
export function missingFields(d: ProjectDraft, today: string): DraftField[] {
  const thisMonth = today.slice(0, 7);
  const missing: DraftField[] = [];
  if (!d.name.trim()) missing.push('name');
  if (!isMonth(d.start, thisMonth)) missing.push('start');
  if (!d.ongoing && (!isMonth(d.end, thisMonth) || (MONTH.test(d.start) && d.end < d.start))) missing.push('end');
  return missing;
}

function lastDayOf(month: string): string {
  const [year, m] = month.split('-').map(Number);
  const day = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return `${month}-${String(day).padStart(2, '0')}`;
}

/** Only for a draft without missing fields. */
export function toPastProject(d: ProjectDraft, today: string): PastProject {
  return {
    name: d.name.trim(),
    client: d.client.trim(),
    role: d.role.trim(),
    start: `${d.start}-01`,
    end: d.ongoing ? today : lastDayOf(d.end),
    summary: d.summary.trim(),
    skills: uniqueSkills(d.skills),
  };
}

export function isAlreadyListed(d: ProjectDraft, existing: PastProject[]): boolean {
  const name = d.name.trim().toLowerCase();
  return existing.some((p) => p.name.trim().toLowerCase() === name);
}

export function blankDraft(): ProjectDraft {
  return { name: '', client: '', role: '', start: '', end: '', ongoing: false, summary: '', skills: [] };
}
