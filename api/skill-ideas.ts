import { answerHosted } from '../server/hostedAi.ts';
import { skillIdeasTask } from '../server/tasks/skillIdeasTask.ts';

export function POST(request: Request): Promise<Response> {
  return answerHosted(request, skillIdeasTask, { apiKey: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL });
}
