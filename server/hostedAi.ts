import type { ApiResponse } from '../src/shared/api/apiResponse.ts';
import type { FailureCode } from '../src/shared/api/failureCode.ts';
import { parseJson, type AiTask } from './aiTask.ts';
import { askOpenRouter, buildPayload } from './openRouter.ts';

interface HostedSettings {
  apiKey: string | undefined;
  model?: string;
}

const reply = (status: number, body: ApiResponse<unknown, FailureCode>) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Browsers always send Origin on a POST, and a page on another website cannot make it match this host. */
function isFromThisSite(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  return request.method === 'POST' && !!origin && !!host && URL.canParse(origin) && new URL(origin).host === host;
}

/** Answers one AI task on the hosted site, where the key lives in the host's environment settings. */
export async function answerHosted(request: Request, task: AiTask, { apiKey, model }: HostedSettings): Promise<Response> {
  if (!isFromThisSite(request)) return reply(403, { success: false, error: 'bad_request' });
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > task.maxBodyBytes) return reply(400, { success: false, error: 'bad_request' });
  const body = await request.text();
  const messages = Buffer.byteLength(body) <= task.maxBodyBytes ? task.toMessages(parseJson(body)) : undefined;
  if (!messages) return reply(400, { success: false, error: 'bad_request' });

  const result = await askOpenRouter(buildPayload(task, messages, model), task.answerSchema, { apiKey, signal: request.signal });
  if ('error' in result) {
    console.warn(`[ai:${task.name}] ${result.error}${result.detail ? `: ${result.detail}` : ''}`);
    return reply(502, { success: false, error: result.error });
  }
  console.info(`[ai:${task.name}] answered, cost ${result.usage?.cost ?? 'unknown'} USD`);
  return reply(200, { success: true, data: result.answer });
}
