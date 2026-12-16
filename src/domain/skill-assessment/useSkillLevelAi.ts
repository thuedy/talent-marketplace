import { useEffect, useRef, useState } from 'react';
import { askAi, explainFailure } from '../../shared/api/askAi';
import { TODAY, toISO } from '../../shared/lib/dates';
import { answersFromAi } from './skillAi';
import { skillLevelResponseSchema } from './skillAiContract';
import type { Answers } from './skillAssessment';

export type SkillLevelAiStatus =
  | { state: 'idle' }
  | { state: 'working' }
  | { state: 'failed'; message: string }
  | { state: 'done'; evidence: string };

/** Asks the AI to answer the four questions from a description. Resolves with the answers, or nothing on failure. */
export function useSkillLevelAi(skill: string) {
  const [status, setStatus] = useState<SkillLevelAiStatus>({ state: 'idle' });
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);

  const fillFrom = async (description: string): Promise<Answers | undefined> => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setStatus({ state: 'working' });
    const response = await askAi('/api/skill-level', { today: toISO(TODAY), skill, description }, skillLevelResponseSchema, controller.signal);
    if (controller.signal.aborted) return undefined;
    if (!response.success) {
      setStatus({ state: 'failed', message: explainFailure(response.error) });
      return undefined;
    }
    const answers = answersFromAi(response.data);
    if (Object.keys(answers).length === 0) {
      setStatus({ state: 'failed', message: `The description doesn’t say enough about ${skill}. Add a bit more, or answer the questions below.` });
      return undefined;
    }
    setStatus({ state: 'done', evidence: response.data.evidence });
    return answers;
  };

  return { status, fillFrom };
}
