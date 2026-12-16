import { z } from 'zod';
import type { FailureCode } from '../src/shared/api/failureCode.ts';
import { parseJson, type AiTask, type ModelMessage } from './aiTask.ts';

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
export const DEFAULT_MODEL = 'anthropic/claude-haiku-5.5';
const TIMEOUT_MS = 45_000;

export type AiResult = { answer: unknown; usage?: Usage } | { error: FailureCode; detail?: string };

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

const FAILURES: Record<number, FailureCode> = { 401: 'bad_key', 402: 'no_credit', 403: 'refused', 429: 'busy' };

function answerFormat({ name, answerSchema }: AiTask) {
  const { $schema: _, ...schema } = z.toJSONSchema(answerSchema);
  return { type: 'json_schema', json_schema: { name, strict: true, schema } };
}

function readCompletion(status: number, completion: Completion, answerSchema: z.ZodType): AiResult {
  const choice = completion.choices?.[0];
  // OpenRouter reports failures during generation inside a 200 response.
  const error = completion.error ?? choice?.error;
  if (error || status >= 400) {
    return { error: FAILURES[error?.code ?? status] ?? 'unavailable', detail: error?.message ?? `HTTP ${status}` };
  }
  if (!choice?.message?.content || choice.finish_reason === 'length') {
    return { error: 'unavailable', detail: `No complete answer (${choice?.finish_reason ?? 'empty'})` };
  }
  const answer = answerSchema.safeParse(parseJson(choice.message.content));
  if (!answer.success) return { error: 'unavailable', detail: 'The answer did not match the answer format' };
  const { prompt_tokens, completion_tokens, cost } = completion.usage ?? {};
  return { answer: answer.data, usage: { prompt_tokens, completion_tokens, cost } };
}

export function buildPayload(task: AiTask, messages: ModelMessage[], model?: string) {
  return {
    model: model?.trim() || DEFAULT_MODEL,
    max_tokens: task.maxAnswerTokens,
    response_format: answerFormat(task),
    provider: { require_parameters: true, data_collection: 'deny' },
    messages,
  };
}

export type Payload = ReturnType<typeof buildPayload>;

export async function askOpenRouter(payload: Payload, answerSchema: z.ZodType, { apiKey, signal }: Settings): Promise<AiResult> {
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
    return readCompletion(response.status, completion.success ? completion.data : {}, answerSchema);
  } catch (e) {
    return { error: 'unavailable', detail: e instanceof Error ? e.message : String(e) };
  }
}
