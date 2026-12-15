import { appendFile } from 'node:fs/promises';
import type { ChatResult, Payload } from './openRouter.ts';

/** Git ignores *.log files. */
export const LOG_FILE = 'llm.log';

const section = (title: string, body: string) => `--- ${title} ---\n${body}`;

/** The request exactly as sent, laid out for reading. The key travels in a header, so it is not part of this. */
export function formatEntry(time: Date, payload: Payload, result: ChatResult): string {
  const { messages, ...settings } = payload;
  return [
    `================ ${time.toLocaleString('sv-SE')} ================`,
    section('SENT: settings', JSON.stringify(settings, null, 2)),
    ...messages.map(({ role, content }, i) => section(`SENT: message ${i + 1} of ${messages.length} (${role})`, content)),
    section('RECEIVED', JSON.stringify(result, null, 2)),
    '\n',
  ].join('\n\n');
}

export async function logExchange(path: string, payload: Payload, result: ChatResult): Promise<void> {
  await appendFile(path, formatEntry(new Date(), payload, result), { mode: 0o600 });
}
