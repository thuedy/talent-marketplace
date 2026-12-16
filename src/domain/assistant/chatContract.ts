import { z } from 'zod';
// The server runs this file directly in Node, which needs file extensions in imports.
import { apiResponseSchema, type ApiResponse } from '../../shared/api/apiResponse.ts';

/** What the browser sends to /api/chat, and what /api/chat answers. Shared by the app and the server. */

export const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});

export const chatRequestSchema = z.object({
  today: z.string(),
  roster: z.string(),
  messages: z.array(chatMessageSchema).min(1),
});

/** Also given to the model as its required answer format. */
export const chatAnswerSchema = z.object({
  text: z.string(),
  peopleIds: z.array(z.string()),
  ideas: z.array(z.string()),
  suggestions: z.array(z.string()),
});

export const failureCodeSchema = z.enum(['no_key', 'bad_key', 'no_credit', 'refused', 'busy', 'bad_request', 'unavailable']);

export const chatResponseSchema = apiResponseSchema(chatAnswerSchema, failureCodeSchema);

export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type ChatAnswer = z.infer<typeof chatAnswerSchema>;
export type FailureCode = z.infer<typeof failureCodeSchema>;
export type ChatResponse = ApiResponse<ChatAnswer, FailureCode>;
