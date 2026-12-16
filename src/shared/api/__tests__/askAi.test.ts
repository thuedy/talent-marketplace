import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { apiResponseSchema } from '../apiResponse';
import { askAi, explainFailure } from '../askAi';
import { failureCodeSchema } from '../failureCode';

const schema = apiResponseSchema(z.object({ level: z.number() }), failureCodeSchema);
const serverReturns = (body: unknown, status = 200) => vi.stubGlobal('fetch', vi.fn(async () => new Response(body as string, { status })));

afterEach(() => vi.unstubAllGlobals());

describe('askAi', () => {
  it('returns the answer', async () => {
    serverReturns(JSON.stringify({ success: true, data: { level: 3 } }));
    expect(await askAi('/api/x', {}, schema)).toEqual({ success: true, data: { level: 3 } });
  });

  it('passes on the failure the server gives', async () => {
    serverReturns(JSON.stringify({ success: false, error: 'no_key' }), 502);
    expect(await askAi('/api/x', {}, schema)).toEqual({ success: false, error: 'no_key' });
  });

  it.each([
    ['an answer of another shape', JSON.stringify({ success: true, data: { level: 'high' } })],
    ['a page that is not JSON', '<html>'],
  ])('reports %s as unavailable', async (_case, body) => {
    serverReturns(body);
    expect(await askAi('/api/x', {}, schema)).toEqual({ success: false, error: 'unavailable' });
  });

  it('reports an unreachable server as unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('offline'))));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await askAi('/api/x', {}, schema)).toEqual({ success: false, error: 'unavailable' });
  });
});

describe('explainFailure', () => {
  it('says what to do when no key is set up', () => expect(explainFailure('no_key')).toMatch(/OPENROUTER_API_KEY/));
});
