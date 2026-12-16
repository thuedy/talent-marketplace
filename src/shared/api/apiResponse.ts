import { z } from 'zod';

/** The envelope every API endpoint answers with. */
export type ApiResponse<T, E extends string = string> = { success: true; data: T } | { success: false; error: E };

export function apiResponseSchema<T extends z.ZodType, E extends z.ZodType<string>>(data: T, error: E) {
  return z.discriminatedUnion('success', [
    z.object({ success: z.literal(true), data }),
    z.object({ success: z.literal(false), error }),
  ]);
}
