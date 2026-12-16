import { useEffect, useRef, useState } from 'react';
import { askAi, explainFailure } from '../../shared/api/askAi';
import { TODAY, toISO } from '../../shared/lib/dates';
import { readAsBase64 } from '../../shared/lib/readFile';
import { SKILL_CATALOG } from '../talent/mock';
import type { PastProject } from '../talent/types';
import { MAX_TEXT_CHARS, projectImportResponseSchema, type ProjectImportRequest } from './projectAiContract';
import { blankDraft, draftFromAi, isAlreadyListed, type ProjectDraft } from './projectDrafts';
import { checkSourceFile } from './projectSource';

export interface ReviewDraft extends ProjectDraft {
  include: boolean;
  /** A project with this name is already on the profile. */
  listed: boolean;
}

export interface ImportResult {
  drafts: ReviewDraft[];
  note: string;
  byAi: boolean;
}

export const blankReviewDraft = (): ReviewDraft => ({ ...blankDraft(), include: true, listed: false });

export type ImportStatus = { state: 'idle' } | { state: 'working' } | { state: 'failed'; message: string };

export interface ProjectSource {
  text: string;
  file?: File;
}

async function toRequest({ text, file }: ProjectSource): Promise<ProjectImportRequest> {
  const base = { today: toISO(TODAY), catalog: SKILL_CATALOG };
  const check = file ? checkSourceFile(file) : undefined;
  if (!file || !check || 'problem' in check) return { ...base, text };
  if (check.kind === 'pdf') return { ...base, text, pdf: { name: file.name, data: await readAsBase64(file) } };
  const combined = [text.trim(), `From ${file.name}:\n${await file.text()}`].filter(Boolean).join('\n\n');
  return { ...base, text: combined.slice(0, MAX_TEXT_CHARS) };
}

/** Reads a description or file with the AI and keeps the drafts it finds for review. */
export function useProjectImport(existing: PastProject[]) {
  const [status, setStatus] = useState<ImportStatus>({ state: 'idle' });
  const [result, setResult] = useState<ImportResult | null>(null);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);

  const read = async (source: ProjectSource) => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setStatus({ state: 'working' });
    const request = await toRequest(source).catch(() => undefined);
    if (!request) return setStatus({ state: 'failed', message: `Couldn’t read ${source.file?.name ?? 'the file'}. Pick it again, or paste the text.` });
    const response = await askAi('/api/project-import', request, projectImportResponseSchema, controller.signal);
    if (controller.signal.aborted) return;
    if (!response.success) return setStatus({ state: 'failed', message: explainFailure(response.error) });
    const drafts = response.data.projects.map(draftFromAi).map((d) => {
      const listed = isAlreadyListed(d, existing);
      return { ...d, listed, include: !listed };
    });
    setStatus({ state: 'idle' });
    if (drafts.length === 0) {
      return setResult({ drafts: [blankReviewDraft()], note: response.data.note || 'AI found no project in that.', byAi: false });
    }
    setResult({ drafts, note: response.data.note, byAi: true });
  };

  const enterManually = () => {
    pending.current?.abort();
    setStatus({ state: 'idle' });
    setResult({ drafts: [blankReviewDraft()], note: '', byAi: false });
  };

  return { status, result, read, enterManually, startOver: () => setResult(null) };
}
