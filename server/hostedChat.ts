import type { ChatResponse } from '../src/domain/assistant/chatContract.ts';
import { askOpenRouter, buildPayload, parseChatRequest } from './openRouter.ts';

const MAX_BODY_BYTES = 500_000;

interface HostedSettings {
  apiKey: string | undefined;
  model?: string;
}

const reply = (status: number, body: ChatResponse) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Browsers always send Origin on a POST, and a page on another website cannot make it match this host. */
function isFromThisSite(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  return request.method === 'POST' && !!origin && !!host && URL.canParse(origin) && new URL(origin).host === host;
}

/** Answers chat questions on the hosted site, where the key lives in the host's environment settings. */
export async function answerHostedChat(request: Request, { apiKey, model }: HostedSettings): Promise<Response> {
  if (!isFromThisSite(request)) return reply(403, { success: false, error: 'bad_request' });
  const body = await request.text();
  const question = body.length <= MAX_BODY_BYTES ? parseChatRequest(body) : undefined;
  if (!question) return reply(400, { success: false, error: 'bad_request' });

  const result = await askOpenRouter(buildPayload(question, model), { apiKey, signal: request.signal });
  if ('error' in result) {
    console.warn(`[chat] ${result.error}${result.detail ? `: ${result.detail}` : ''}`);
    return reply(502, { success: false, error: result.error });
  }
  console.info(`[chat] answered, cost ${result.usage?.cost ?? 'unknown'} USD`);
  return reply(200, { success: true, data: result.answer });
}
