import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { MessagePart } from '../aiTask.ts';
import { AI_ROUTES } from '../aiRoutes.ts';
import { formatEntry } from '../llmLog.ts';
import { buildPayload } from '../openRouter.ts';
import { projectImportTask } from '../tasks/projectImportTask.ts';
import { skillIdeasTask } from '../tasks/skillIdeasTask.ts';
import { skillLevelTask } from '../tasks/skillLevelTask.ts';

const userText = (content: string | MessagePart[] | undefined) =>
  typeof content === 'string' ? content : (content ?? []).map((p) => (p.type === 'text' ? p.text : '')).join('\n');

describe('skillLevelTask', () => {
  const request = { today: '2026-12-16', skill: 'Accessibility', description: 'I ran WCAG audits on two client projects this year.' };

  it('asks about one skill with the four questions, and passes the description as the user message', () => {
    const [system, user] = skillLevelTask.toMessages(request)!;
    expect(system.content).toContain('Accessibility');
    expect(system.content).toContain('two_to_four_projects');
    expect(system.content).toContain('2026-12-16');
    expect(user).toEqual({ role: 'user', content: request.description });
  });

  it('refuses a description too short to judge', () => {
    expect(skillLevelTask.toMessages({ ...request, description: 'yes' })).toBeUndefined();
  });
});

describe('skillIdeasTask', () => {
  it('sends the profile and the skill names to choose from', () => {
    const [system, user] = skillIdeasTask.toMessages({ profile: '{"role":"Designer"}', catalog: ['Figma', 'Research'] })!;
    expect(system.content).toContain('Figma, Research');
    expect(user.content).toContain('"role":"Designer"');
  });
});

describe('projectImportTask', () => {
  const base = { today: '2026-12-16', catalog: ['Research'] };

  it('reads a description', () => {
    const [, user] = projectImportTask.toMessages({ ...base, text: 'Helio portal, 2026' })!;
    expect(userText(user.content)).toContain('Helio portal, 2026');
  });

  it('attaches an uploaded PDF as a file', () => {
    const [, user] = projectImportTask.toMessages({ ...base, text: '', pdf: { name: 'cv.pdf', data: 'JVBERi0x' } })!;
    expect(user.content).toContainEqual({ type: 'file', file: { filename: 'cv.pdf', file_data: 'data:application/pdf;base64,JVBERi0x' } });
  });

  it.each([
    ['a file that is not a PDF', 'UEsDBBQ='],
    ['data that is not base64', 'JVBERi0x <script>'],
  ])('refuses %s without asking the model', (_case, data) => {
    expect(projectImportTask.toMessages({ ...base, text: '', pdf: { name: 'cv.pdf', data } })).toBeUndefined();
  });

  it('refuses a request with nothing to read', () => {
    expect(projectImportTask.toMessages({ ...base, text: '  ' })).toBeUndefined();
  });

  it('names an uploaded file in the local log without copying it', () => {
    const messages = projectImportTask.toMessages({ ...base, text: '', pdf: { name: 'cv.pdf', data: 'JVBERi0x'.repeat(200) } })!;
    const entry = formatEntry(new Date(), buildPayload(projectImportTask, messages), { error: 'busy' });
    expect(entry).toContain('[file cv.pdf');
    expect(entry).not.toContain('JVBERi0x');
  });
});

describe('AI_ROUTES', () => {
  it.each(Object.keys(AI_ROUTES))('%s has a Vercel function', (path) => {
    expect(existsSync(join(import.meta.dirname, '../..', `${path}.ts`))).toBe(true);
  });
});
