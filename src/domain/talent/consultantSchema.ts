import { z } from 'zod';
import type { Consultant } from './types';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const skillSchema = z.object({
  name: z.string().min(1),
  level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
});

const pastProjectSchema = z.object({
  name: z.string(),
  client: z.string(),
  role: z.string(),
  start: isoDate,
  end: isoDate,
  summary: z.string(),
  skills: z.array(z.string()).optional(),
});

export const consultantSchema: z.ZodType<Consultant> = z.object({
  id: z.string().min(1),
  name: z.string(),
  role: z.string(),
  seniority: z.enum(['Junior', 'Mid', 'Senior']),
  practice: z.enum(['Design', 'Development', 'Data']),
  location: z.string(),
  languages: z.array(z.string()),
  skills: z.array(skillSchema),
  about: z.string().optional(),
  goals: z.object({
    skillsToGrow: z.array(z.string()),
    preferredNextProject: z.string(),
    note: z.string().optional(),
  }),
  pastProjects: z.array(pastProjectSchema),
  lastUpdated: isoDate,
});
