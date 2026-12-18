import { z } from 'zod';
import { consultantSchema } from './consultantSchema';
import type { Consultant } from './types';

const storedConsultantsSchema = z.array(consultantSchema).min(1);

export type StoredProfiles = { kind: 'none' } | { kind: 'valid'; consultants: Consultant[] } | { kind: 'invalid'; reason: string };

/** Profiles saved earlier in this browser session. Anything that no longer fits the model is reported, not trusted. */
export function parseStoredProfiles(raw: string | null): StoredProfiles {
  if (raw === null) return { kind: 'none' };
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error: unknown) {
    return { kind: 'invalid', reason: error instanceof Error ? error.message : 'Not valid JSON' };
  }
  const parsed = storedConsultantsSchema.safeParse(json);
  if (!parsed.success) return { kind: 'invalid', reason: z.prettifyError(parsed.error) };
  return { kind: 'valid', consultants: parsed.data };
}
