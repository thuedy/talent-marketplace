import { MAX_PDF_BYTES } from './projectAiContract';

export const ACCEPTED_FILES = '.pdf,.txt,.md,application/pdf,text/plain,text/markdown';

export type SourceFileKind = 'pdf' | 'text';

/** What kind of upload this is, or why it can't be used. */
export function checkSourceFile(file: { name: string; type: string; size: number }): { kind: SourceFileKind } | { problem: string } {
  const name = file.name.toLowerCase();
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) {
    return file.size <= MAX_PDF_BYTES ? { kind: 'pdf' } : { problem: `${file.name} is too big. PDFs can be up to ${MAX_PDF_BYTES / 1_000_000} MB.` };
  }
  if (file.type.startsWith('text/') || name.endsWith('.txt') || name.endsWith('.md')) return { kind: 'text' };
  return { problem: `${file.name} can’t be read here. Use a PDF, a text file, or paste the text.` };
}
