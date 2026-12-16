import { answerHosted } from '../server/hostedAi.ts';
import { chatTask } from '../server/tasks/chatTask.ts';

export function POST(request: Request): Promise<Response> {
  return answerHosted(request, chatTask, { apiKey: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL });
}
