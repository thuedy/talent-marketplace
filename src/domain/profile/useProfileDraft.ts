import { useState } from 'react';
import { SKILL_CATALOG } from '../talent/mock';
import type { Consultant, SkillLevel } from '../talent/types';
import {
  draftFrom,
  withNewGrowSkill,
  withNewSkill,
  withSkillAdded,
  withSkillLevel,
  withoutGrowSkill,
  withoutSkill,
  type ProfileDraft,
} from './profileDraft';

export interface ProfileDraftActions {
  change: (patch: Partial<ProfileDraft>) => void;
  addSkill: () => void;
  addSuggestedSkill: (name: string, level: SkillLevel) => void;
  setSkillLevel: (index: number, level: SkillLevel) => void;
  removeSkill: (index: number) => void;
  addGrowSkill: () => void;
  removeGrowSkill: (name: string) => void;
}

export function useProfileDraft(consultant: Consultant | undefined): readonly [ProfileDraft, ProfileDraftActions] {
  const [draft, setDraft] = useState(() => draftFrom(consultant));
  const actions: ProfileDraftActions = {
    change: (patch) => setDraft((d) => ({ ...d, ...patch })),
    addSkill: () => setDraft((d) => withNewSkill(d, SKILL_CATALOG)),
    addSuggestedSkill: (name, level) => setDraft((d) => withSkillAdded(d, name, level)),
    setSkillLevel: (index, level) => setDraft((d) => withSkillLevel(d, index, level)),
    removeSkill: (index) => setDraft((d) => withoutSkill(d, index)),
    addGrowSkill: () => setDraft((d) => withNewGrowSkill(d, SKILL_CATALOG)),
    removeGrowSkill: (name) => setDraft((d) => withoutGrowSkill(d, name)),
  };
  return [draft, actions] as const;
}
