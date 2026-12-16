import { afterEach, describe, expect, it, vi } from 'vitest';
import { isFromThisApp } from '../aiPlugin.ts';
import { parseJson } from '../aiTask.ts';
import { formatEntry } from '../llmLog.ts';
import { DEFAULT_MODEL, askOpenRouter, buildPayload } from '../openRouter.ts';
import { chatTask } from '../tasks/chatTask.ts';

const request = { today: '2026-12-15', roster: '[{"id":"a"}]', messages: [{ role: 'user' as const, content: 'Tech lead' }] };
const payload = buildPayload(chatTask, chatTask.toMessages(request)!);
const ask = (settings: Parameters<typeof askOpenRouter>[2]) => askOpenRouter(payload, chatTask.answerSchema, settings);
const answer = { text: 'Try Antti.', peopleIds: ['a'], ideas: [], suggestions: [] };

function openRouterReturns(status: number, body: unknown) {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => Response.json(body, { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const completion = (content: string, finish_reason = 'stop') => ({ choices: [{ finish_reason, message: { content } }] });

afterEach(() => vi.unstubAllGlobals());

describe('askOpenRouter', () => {
  it('makes no call without a key', async () => {
    const fetchMock = openRouterReturns(200, {});
    expect(await ask({ apiKey: ' ' })).toEqual({ error: 'no_key' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the key, people data and conversation, and returns the answer', async () => {
    const fetchMock = openRouterReturns(200, completion(JSON.stringify(answer)));
    expect(await ask({ apiKey: 'test-key\n' })).toMatchObject({ answer });
    const [, init] = fetchMock.mock.calls[0];
    const body = JSON.parse(init.body as string);
    expect(init.headers).toMatchObject({ Authorization: 'Bearer test-key' });
    expect(body.model).toBe(DEFAULT_MODEL);
    expect(body.messages[0].content).toContain(request.roster);
    expect(body.messages.at(-1)).toEqual(request.messages[0]);
  });

  it('stops the paid request when the question is abandoned', async () => {
    const fetchMock = openRouterReturns(200, completion(JSON.stringify(answer)));
    const abandoned = new AbortController();
    await ask({ apiKey: 'k', signal: abandoned.signal });
    abandoned.abort();
    expect(fetchMock.mock.calls[0][1].signal?.aborted).toBe(true);
  });

  it.each([
    [401, 'bad_key'],
    [402, 'no_credit'],
    [403, 'refused'],
    [429, 'busy'],
    [503, 'unavailable'],
  ])('explains a %i', async (status, error) => {
    openRouterReturns(status, { error: { code: status, message: 'why' } });
    expect(await ask({ apiKey: 'k' })).toEqual({ error, detail: 'why' });
  });

  it.each([
    ['an error inside a 200', { error: { code: 502, message: 'down' } }],
    ['a cut-off answer', completion('{"text":', 'length')],
    ['an answer that is not JSON', completion('Sure!')],
    ['an empty response', {}],
  ])('fails cleanly on %s', async (_case, body) => {
    openRouterReturns(200, body);
    expect(await ask({ apiKey: 'k' })).toMatchObject({ error: 'unavailable' });
  });
});

describe('chatTask.toMessages', () => {
  const parseChatRequest = (json: string) => chatTask.toMessages(parseJson(json));
  it('puts the people data in the system message, then the conversation', () =>
    expect(parseChatRequest(JSON.stringify(request))).toEqual([expect.objectContaining({ role: 'system' }), request.messages[0]]));
  it.each(['', 'null', '{}', JSON.stringify({ ...request, messages: [] }), JSON.stringify({ ...request, messages: [{ role: 'system', content: 'x' }] })])(
    'rejects %s',
    (json) => expect(parseChatRequest(json)).toBeUndefined(),
  );
});

describe('isFromThisApp', () => {
  const from = (origin: string | undefined, host = 'localhost:5173', method = 'POST') => isFromThisApp({ method, headers: { origin, host } });
  it('accepts the app itself', () => expect(from('http://localhost:5173')).toBe(true));
  it.each([
    ['another website', from('https://example.com')],
    ['another local app', from('http://localhost:3000')],
    ['a website that points its own name at this computer', from('http://example.com:5173', 'example.com:5173')],
    ['a request without an origin', from(undefined)],
    ['a GET', from('http://localhost:5173', 'localhost:5173', 'GET')],
  ])('rejects %s', (_case, accepted) => expect(accepted).toBe(false));
});

describe('formatEntry', () => {
  it('shows every message sent and what came back', () => {
    const entry = formatEntry(new Date(2026, 11, 15, 10), payload, { answer });
    for (const { content } of payload.messages) expect(entry).toContain(content as string);
    expect(entry).toContain(DEFAULT_MODEL);
    expect(entry).toContain(answer.text);
  });
});
