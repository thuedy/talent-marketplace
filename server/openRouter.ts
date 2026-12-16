import { z } from 'zod';
import {
  chatAnswerSchema,
  chatRequestSchema,
  type ChatAnswer,
  type ChatRequest,
  type FailureCode,
} from '../src/domain/assistant/chatContract.ts';
import { systemPrompt } from './systemPrompt.ts';

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
export const DEFAULT_MODEL = 'anthropic/claude-haiku-5.5';
const MAX_ANSWER_TOKENS = 3000;
const TIMEOUT_MS = 45_000;

export type ChatResult = { answer: ChatAnswer; usage?: Usage } | { error: FailureCode; detail?: string };

type Usage = z.infer<typeof usageSchema>;

interface Settings {
  apiKey: string | undefined;
  signal?: AbortSignal;
}

const usageSchema = z.object({
  prompt_tokens: z.number().optional(),
  completion_tokens: z.number().optional(),
  cost: z.number().optional(), // US dollars
});

const failureSchema = z.object({ code: z.number().optional(), message: z.string().optional() });

const completionSchema = z.object({
  usage: usageSchema.optional(),
  error: failureSchema.optional(),
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullish(),
        message: z.object({ content: z.string().nullish() }).optional(),
        error: failureSchema.optional(),
      }),
    )
    .optional(),
});

type Completion = z.infer<typeof completionSchema>;

const { $schema: _, ...answerJsonSchema } = z.toJSONSchema(chatAnswerSchema);
const ANSWER_FORMAT = {
  type: 'json_schema',
  json_schema: { name: 'staffing_answer', strict: true, schema: answerJsonSchema },
};

const FAILURES: Record<number, FailureCode> = { 401: 'bad_key', 402: 'no_credit', 403: 'refused', 429: 'busy' };

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}

export function parseChatRequest(json: string): ChatRequest | undefined {
  const parsed = chatRequestSchema.safeParse(parseJson(json));
  return parsed.success ? parsed.data : undefined;
}

function readCompletion(status: number, completion: Completion): ChatResult {
  const choice = completion.choices?.[0];
  // OpenRouter reports failures during generation inside a 200 response.
  const error = completion.error ?? choice?.error;
  if (error || status >= 400) {
    return { error: FAILURES[error?.code ?? status] ?? 'unavailable', detail: error?.message ?? `HTTP ${status}` };
  }
  if (!choice?.message?.content || choice.finish_reason === 'length') {
    return { error: 'unavailable', detail: `No complete answer (${choice?.finish_reason ?? 'empty'})` };
  }
  const answer = chatAnswerSchema.safeParse(parseJson(choice.message.content));
  if (!answer.success) return { error: 'unavailable', detail: 'The answer did not match the answer format' };
  const { prompt_tokens, completion_tokens, cost } = completion.usage ?? {};
  return { answer: answer.data, usage: { prompt_tokens, completion_tokens, cost } };
}

export function buildPayload({ today, roster, messages }: ChatRequest, model?: string) {
  return {
    model: model?.trim() || DEFAULT_MODEL,
    max_tokens: MAX_ANSWER_TOKENS,
    response_format: ANSWER_FORMAT,
    provider: { require_parameters: true, data_collection: 'deny' },
    messages: [{ role: 'system', content: systemPrompt(today, roster) }, ...messages],
  };
}

export type Payload = ReturnType<typeof buildPayload>;

export async function askOpenRouter(payload: Payload, { apiKey, signal }: Settings): Promise<ChatResult> {
  const key = apiKey?.trim();
  if (!key) return { error: 'no_key' };
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.any([AbortSignal.timeout(TIMEOUT_MS), ...(signal ? [signal] : [])]),
      body: JSON.stringify(payload),
    });
    const completion = completionSchema.safeParse(await response.json());
    // A body of an unknown shape still gets its failure read from the HTTP status.
    return readCompletion(response.status, completion.success ? completion.data : {});
  } catch (e) {
    return { error: 'unavailable', detail: e instanceof Error ? e.message : String(e) };
  }
}
