import { systemPrompt } from './systemPrompt.ts';

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
export const DEFAULT_MODEL = 'anthropic/claude-haiku-5.5';
const MAX_ANSWER_TOKENS = 3000;
const TIMEOUT_MS = 45_000;

export type FailureCode = 'no_key' | 'bad_key' | 'no_credit' | 'refused' | 'busy' | 'bad_request' | 'unavailable';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  today: string;
  roster: string;
  messages: ChatMessage[];
}

export type ChatResult = { answer: unknown; usage?: Usage } | { error: FailureCode; detail?: string };

interface Usage {
  prompt_tokens?: number;
  completion_tokens?: number;
  cost?: number; // US dollars
}

interface Settings {
  apiKey: string | undefined;
  signal?: AbortSignal;
}

interface Completion {
  usage?: Usage;
  error?: { code?: number; message?: string };
  choices?: { finish_reason?: string; message?: { content?: string }; error?: { code?: number; message?: string } }[];
}

const texts = { type: 'array', items: { type: 'string' } };
const ANSWER_FORMAT = {
  type: 'json_schema',
  json_schema: {
    name: 'staffing_answer',
    strict: true,
    schema: {
      type: 'object',
      properties: { text: { type: 'string' }, peopleIds: texts, ideas: texts, suggestions: texts },
      required: ['text', 'peopleIds', 'ideas', 'suggestions'],
      additionalProperties: false,
    },
  },
};

const FAILURES: Record<number, FailureCode> = { 401: 'bad_key', 402: 'no_credit', 403: 'refused', 429: 'busy' };

const isMessage = (m: unknown): m is ChatMessage => {
  const { role, content } = (m ?? {}) as Partial<ChatMessage>;
  return (role === 'user' || role === 'assistant') && typeof content === 'string';
};

export function parseChatRequest(json: string): ChatRequest | undefined {
  try {
    const { today, roster, messages } = (JSON.parse(json) ?? {}) as Partial<ChatRequest>;
    if (typeof today !== 'string' || typeof roster !== 'string') return undefined;
    if (!Array.isArray(messages) || !messages.length || !messages.every(isMessage)) return undefined;
    return { today, roster, messages };
  } catch {
    return undefined;
  }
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
  const { prompt_tokens, completion_tokens, cost } = completion.usage ?? {};
  return { answer: JSON.parse(choice.message.content), usage: { prompt_tokens, completion_tokens, cost } };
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
    return readCompletion(response.status, (await response.json()) as Completion);
  } catch (e) {
    return { error: 'unavailable', detail: e instanceof Error ? e.message : String(e) };
  }
}
