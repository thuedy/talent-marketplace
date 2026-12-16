import { chatAnswerSchema, chatRequestSchema } from '../../src/domain/assistant/chatContract.ts';
import { defineTask } from '../aiTask.ts';
import { systemPrompt } from '../systemPrompt.ts';

export const chatTask = defineTask({
  name: 'staffing_answer',
  maxBodyBytes: 500_000,
  maxAnswerTokens: 3000,
  requestSchema: chatRequestSchema,
  answerSchema: chatAnswerSchema,
  messages: ({ today, roster, messages }) => [{ role: 'system', content: systemPrompt(today, roster) }, ...messages],
});
