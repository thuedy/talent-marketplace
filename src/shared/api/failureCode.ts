import { z } from 'zod';

/** Why an AI endpoint could not answer. The browser shows its own explanation for each. */
export const failureCodeSchema = z.enum(['no_key', 'bad_key', 'no_credit', 'refused', 'busy', 'bad_request', 'unavailable']);

export type FailureCode = z.infer<typeof failureCodeSchema>;
