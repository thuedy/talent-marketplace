import type { z } from 'zod';
import type { ApiResponse } from './apiResponse';
import type { FailureCode } from './failureCode';

export type AiResponse<T> = ApiResponse<T, FailureCode>;

const UNAVAILABLE = { success: false, error: 'unavailable' } as const;

const EXPLANATIONS: Record<FailureCode, string> = {
  no_key: 'The AI isn’t set up yet: add OPENROUTER_API_KEY to .env.local.',
  bad_key: 'OpenRouter didn’t accept the API key.',
  no_credit: 'The OpenRouter account is out of credit.',
  refused: 'OpenRouter refused the request, possibly because of a spending limit.',
  busy: 'The AI is busy right now. Try again in a moment.',
  bad_request: 'The AI couldn’t read that request.',
  unavailable: 'The AI didn’t answer. Try again in a moment.',
};

export function explainFailure(code: FailureCode): string {
  return EXPLANATIONS[code];
}

/** Posts to one of the app's AI endpoints. Never throws: any failure comes back as an error code. */
export async function askAi<T>(path: string, body: unknown, responseSchema: z.ZodType<AiResponse<T>>, signal?: AbortSignal): Promise<AiResponse<T>> {
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify(body),
    });
    const parsed = responseSchema.safeParse(await response.json());
    return parsed.success ? parsed.data : UNAVAILABLE;
  } catch (e) {
    if (!signal?.aborted) console.warn(`${path} could not be reached`, e);
    return UNAVAILABLE;
  }
}
