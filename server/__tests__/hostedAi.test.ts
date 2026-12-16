import { afterEach, describe, expect, it, vi } from 'vitest';
import { answerHosted } from '../hostedAi.ts';
import { chatTask } from '../tasks/chatTask.ts';

const SITE = 'https://talent.example.vercel.app';
const question = { today: '2026-12-15', roster: '[{"id":"a"}]', messages: [{ role: 'user', content: 'Tech lead' }] };
const answer = { text: 'Try Antti.', peopleIds: ['a'], ideas: [], suggestions: [] };

function chatRequest(body: unknown, origin: string | null = SITE): Request {
  const headers = new Headers({ 'Content-Type': 'application/json', host: new URL(SITE).host });
  if (origin) headers.set('origin', origin);
  return new Request(`${SITE}/api/chat`, { method: 'POST', headers, body: JSON.stringify(body) });
}

function openRouterReturns(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => Response.json(body, { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const completion = (content: string) => ({ choices: [{ finish_reason: 'stop', message: { content } }], usage: { cost: 0.002 } });

afterEach(() => vi.unstubAllGlobals());

describe('answerHosted', () => {
  it('returns the model answer for a question from the site itself', async () => {
    openRouterReturns(200, completion(JSON.stringify(answer)));
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const response = await answerHosted(chatRequest(question), chatTask, { apiKey: 'k' });
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ success: true, data: answer });
  });

  it.each([
    ['another website', 'https://evil.example'],
    ['no origin, as from a script', null],
  ])('refuses requests from %s without spending credit', async (_case, origin) => {
    const fetchMock = openRouterReturns(200, completion(JSON.stringify(answer)));
    const response = await answerHosted(chatRequest(question, origin), chatTask, { apiKey: 'k' });
    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a malformed question without calling OpenRouter', async () => {
    const fetchMock = openRouterReturns(200, {});
    const response = await answerHosted(chatRequest({ messages: [] }), chatTask, { apiKey: 'k' });
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('passes on the failure code so the chat can explain the rule-based fallback', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const response = await answerHosted(chatRequest(question), chatTask, { apiKey: undefined });
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ success: false, error: 'no_key' });
  });
});
