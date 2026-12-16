import type { AiTask } from './aiTask.ts';
import { chatTask } from './tasks/chatTask.ts';
import { projectImportTask } from './tasks/projectImportTask.ts';
import { skillIdeasTask } from './tasks/skillIdeasTask.ts';
import { skillLevelTask } from './tasks/skillLevelTask.ts';

/** Every AI endpoint the app calls, by path. Each has a Vercel function of the same name in api/. */
export const AI_ROUTES: Record<string, AiTask> = {
  '/api/chat': chatTask,
  '/api/skill-level': skillLevelTask,
  '/api/skill-ideas': skillIdeasTask,
  '/api/project-import': projectImportTask,
};
