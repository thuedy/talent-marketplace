import type { z } from 'zod';

export type MessagePart = { type: 'text'; text: string } | { type: 'file'; file: { filename: string; file_data: string } };

export interface ModelMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | MessagePart[];
}

/** One kind of question the app may ask the model: what it accepts, what it sends, and the answer format it requires. */
export interface AiTask {
  /** Names the answer format for the model and the task in logs. */
  name: string;
  maxBodyBytes: number;
  maxAnswerTokens: number;
  answerSchema: z.ZodType;
  /** The messages for the model, or undefined when the body is not a valid request. */
  toMessages: (body: unknown) => ModelMessage[] | undefined;
}

interface TaskSpec<Request> extends Omit<AiTask, 'toMessages'> {
  requestSchema: z.ZodType<Request>;
  messages: (request: Request) => ModelMessage[];
}

export function defineTask<Request>({ requestSchema, messages, ...task }: TaskSpec<Request>): AiTask {
  return {
    ...task,
    toMessages: (body) => {
      const parsed = requestSchema.safeParse(body);
      return parsed.success ? messages(parsed.data) : undefined;
    },
  };
}

export function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}
