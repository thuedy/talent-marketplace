import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { loadEnv, type Plugin, type ResolvedConfig } from 'vite';
import type { ChatResponse } from '../src/domain/assistant/chatContract.ts';
import { LOG_FILE, logExchange } from './llmLog.ts';
import { askOpenRouter, buildPayload, parseChatRequest, type ChatResult } from './openRouter.ts';

const MAX_BODY_BYTES = 500_000;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** Other websites open in the same browser can reach localhost too, and must not spend the key's credit. */
export function isFromThisApp({ method, headers }: Pick<IncomingMessage, 'method' | 'headers'>): boolean {
  const { origin, host } = headers;
  if (method !== 'POST' || !origin || !URL.canParse(origin)) return false;
  const url = new URL(origin);
  return url.host === host && LOCAL_HOSTS.has(url.hostname);
}

async function readBody(req: IncomingMessage): Promise<string | undefined> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) return undefined;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function send(res: ServerResponse, status: number, body: ChatResponse): void {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function answer(req: IncomingMessage, { root, logger }: ResolvedConfig, signal: AbortSignal): Promise<ChatResult> {
  const body = await readBody(req);
  const request = body === undefined ? undefined : parseChatRequest(body);
  if (!request) return { error: 'bad_request' };
  // Read on every question, so a newly pasted key works straight away.
  const env = loadEnv('development', root, 'OPENROUTER_');
  const payload = buildPayload(request, env.OPENROUTER_MODEL);
  const result = await askOpenRouter(payload, { apiKey: env.OPENROUTER_API_KEY, signal });
  const nothingSent = 'error' in result && result.error === 'no_key';
  if (!nothingSent) {
    await logExchange(join(root, LOG_FILE), payload, result).catch((e) => logger.warn(`[chat] could not write ${LOG_FILE}: ${e}`));
  }
  return result;
}

/** Answers chat questions from the dev server, so the OpenRouter key never reaches the browser. */
export function chatPlugin(): Plugin {
  return {
    name: 'assistant-chat',
    apply: 'serve',
    configureServer({ config, middlewares }) {
      middlewares.use('/api/chat', async (req, res) => {
        if (!isFromThisApp(req)) return send(res, 403, { success: false, error: 'bad_request' });
        const abandoned = new AbortController();
        res.on('close', () => abandoned.abort());
        try {
          const result = await answer(req, config, abandoned.signal);
          if (abandoned.signal.aborted) return;
          if ('error' in result) {
            config.logger.warn(`[chat] ${result.error}${result.detail ? `: ${result.detail}` : ''}`);
            return send(res, 502, { success: false, error: result.error });
          }
          send(res, 200, { success: true, data: result.answer });
        } catch (e) {
          config.logger.error(`[chat] ${e instanceof Error ? e.message : String(e)}`);
          send(res, 500, { success: false, error: 'unavailable' });
        }
      });
    },
  };
}
