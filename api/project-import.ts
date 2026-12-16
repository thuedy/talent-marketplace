import { answerHosted } from '../server/hostedAi.ts';
import { projectImportTask } from '../server/tasks/projectImportTask.ts';

export function POST(request: Request): Promise<Response> {
  return answerHosted(request, projectImportTask, { apiKey: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL });
}
