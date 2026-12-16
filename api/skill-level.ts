import { answerHosted } from '../server/hostedAi.ts';
import { skillLevelTask } from '../server/tasks/skillLevelTask.ts';

export function POST(request: Request): Promise<Response> {
  return answerHosted(request, skillLevelTask, { apiKey: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL });
}
