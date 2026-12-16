import { z } from 'zod';
// The server runs this file directly in Node, which needs file extensions in imports.
import { apiResponseSchema } from '../../shared/api/apiResponse.ts';
import { failureCodeSchema } from '../../shared/api/failureCode.ts';

/** What the browser sends to /api/project-import, and what it answers. */

export const MAX_PDF_BYTES = 2_500_000;
export const MAX_TEXT_CHARS = 40_000;
const MAX_PDF_BASE64 = Math.ceil(MAX_PDF_BYTES / 3) * 4;
/** Base64 of a file that starts with "%PDF", so anything else is refused before it is paid for. */
const PDF_BASE64 = /^JVBER[A-Za-z0-9+/]*={0,2}$/;

export const projectImportRequestSchema = z
  .object({
    today: z.string(),
    text: z.string().max(MAX_TEXT_CHARS),
    pdf: z.object({ name: z.string().min(1).max(200), data: z.string().max(MAX_PDF_BASE64).regex(PDF_BASE64) }).optional(),
    catalog: z.array(z.string().max(80)).max(400),
  })
  .refine((r) => r.text.trim().length > 0 || r.pdf, { message: 'Give a description or a file' });

export const projectDraftSchema = z.object({
  name: z.string(),
  client: z.string(),
  role: z.string(),
  /** "YYYY-MM", or "" when the text doesn't say. */
  start: z.string(),
  /** "YYYY-MM", "present" for ongoing work, or "" when the text doesn't say. */
  end: z.string(),
  summary: z.string(),
  skills: z.array(z.string()),
});

export const projectImportAnswerSchema = z.object({
  projects: z.array(projectDraftSchema),
  /** A short remark for the person, e.g. what was unclear. Empty when there is nothing to say. */
  note: z.string(),
});

export const projectImportResponseSchema = apiResponseSchema(projectImportAnswerSchema, failureCodeSchema);

export type ProjectImportRequest = z.infer<typeof projectImportRequestSchema>;
export type AiProjectDraft = z.infer<typeof projectDraftSchema>;
export type ProjectImportAnswer = z.infer<typeof projectImportAnswerSchema>;
