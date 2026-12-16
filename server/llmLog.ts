import { appendFile } from 'node:fs/promises';
import type { MessagePart } from './aiTask.ts';
import type { AiResult, Payload } from './openRouter.ts';

/** Git ignores *.log files. */
export const LOG_FILE = 'llm.log';

const section = (title: string, body: string) => `--- ${title} ---\n${body}`;

/** Uploaded files are named, not copied: the log would fill with base64 and keep a copy of someone's CV. */
function readable(content: string | MessagePart[]): string {
  if (typeof content === 'string') return content;
  return content
    .map((part) => (part.type === 'text' ? part.text : `[file ${part.file.filename}, ${Math.round(part.file.file_data.length / 1024)} KB as base64]`))
    .join('\n');
}

/** The request exactly as sent, laid out for reading. The key travels in a header, so it is not part of this. */
export function formatEntry(time: Date, payload: Payload, result: AiResult): string {
  const { messages, ...settings } = payload;
  return [
    `================ ${time.toLocaleString('sv-SE')} ================`,
    section('SENT: settings', JSON.stringify(settings, null, 2)),
    ...messages.map(({ role, content }, i) => section(`SENT: message ${i + 1} of ${messages.length} (${role})`, readable(content))),
    section('RECEIVED', JSON.stringify(result, null, 2)),
    '\n',
  ].join('\n\n');
}

export async function logExchange(path: string, payload: Payload, result: AiResult): Promise<void> {
  await appendFile(path, formatEntry(new Date(), payload, result), { mode: 0o600 });
}
