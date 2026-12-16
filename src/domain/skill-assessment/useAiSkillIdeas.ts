import { useEffect, useState } from 'react';
import { askAi } from '../../shared/api/askAi';
import type { FailureCode } from '../../shared/api/failureCode';
import { SKILL_CATALOG } from '../talent/mock';
import type { Consultant } from '../talent/types';
import { describeProfileForAi } from './skillAi';
import { skillIdeasResponseSchema, type SkillIdeasAnswer } from './skillAiContract';

type Ideas = SkillIdeasAnswer['skills'];

/** Worth asking again on the next visit; anything else won't change within the session. */
const PASSING_FAILURES = new Set<FailureCode>(['busy', 'unavailable']);

/** By profile, for the session. Lasting failures are kept too, so a missing key doesn't mean a request on every page. */
const answered = new Map<string, Ideas | null>();
const asking = new Map<string, Promise<void>>();

/** Skills are left out of the key: a newly added skill is filtered out of the ideas instead of asking again. */
const keyOf = (c: Consultant) => `${c.id}:${describeProfileForAi({ ...c, skills: [] })}`;

function ask(key: string, consultant: Consultant): Promise<void> {
  const already = asking.get(key);
  if (already) return already;
  const body = { profile: describeProfileForAi(consultant), catalog: SKILL_CATALOG };
  const request = askAi('/api/skill-ideas', body, skillIdeasResponseSchema).then((response) => {
    asking.delete(key);
    if (response.success) answered.set(key, response.data.skills);
    else if (!PASSING_FAILURES.has(response.error)) answered.set(key, null);
  });
  asking.set(key, request);
  return request;
}

/** AI skill ideas for a profile; undefined while waiting or when the AI could not answer. */
export function useAiSkillIdeas(consultant: Consultant): Ideas | undefined {
  const key = keyOf(consultant);
  const [, setAnsweredKey] = useState<string | null>(null);

  useEffect(() => {
    if (answered.has(key)) return;
    let current = true;
    void ask(key, consultant).then(() => current && setAnsweredKey(key));
    return () => {
      current = false;
    };
  }, [key]); // The key holds everything in the profile that should lead to a new request.

  return answered.get(key) ?? undefined;
}
