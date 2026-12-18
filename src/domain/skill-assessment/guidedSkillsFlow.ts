import type { Skill, SkillLevel } from '../talent/types';
import { assess, type Answers, type Assessment, type QuestionKey } from './skillAssessment';

export type GuidedStep = 'choose' | 'assess' | 'review';

export interface GuidedSkillsState {
  step: GuidedStep;
  selected: string[];
  /** Index into `selected` of the skill being assessed. */
  current: number;
  answers: Record<string, Answers>;
  /** Levels the consultant picked instead of the suggested one. */
  overrides: Record<string, SkillLevel>;
}

export type GuidedSkillsAction =
  | { type: 'toggle'; skill: string }
  | { type: 'add'; skill: string }
  | { type: 'remove'; skill: string }
  | { type: 'startAssessing' }
  | { type: 'answer'; key: QuestionKey; value: number }
  | { type: 'fill'; answers: Answers }
  | { type: 'override'; level: SkillLevel }
  | { type: 'clearOverride' }
  | { type: 'back' }
  | { type: 'next' }
  | { type: 'edit'; index: number }
  | { type: 'backFromReview' };

export const INITIAL_GUIDED_SKILLS: GuidedSkillsState = {
  step: 'choose',
  selected: [],
  current: 0,
  answers: {},
  overrides: {},
};

export function guidedSkillsReducer(state: GuidedSkillsState, action: GuidedSkillsAction): GuidedSkillsState {
  const skill = currentSkill(state);
  switch (action.type) {
    case 'toggle':
      return state.selected.includes(action.skill) ? removeSkill(state, action.skill) : addSkill(state, action.skill);
    case 'add':
      return addSkill(state, action.skill);
    case 'remove':
      return removeSkill(state, action.skill);
    case 'startAssessing':
      return { ...state, step: 'assess', current: 0 };
    case 'answer':
      if (!skill) return state;
      return { ...state, answers: { ...state.answers, [skill]: { ...state.answers[skill], [action.key]: action.value } } };
    case 'fill':
      if (!skill) return state;
      return { ...state, answers: { ...state.answers, [skill]: action.answers } };
    case 'override':
      if (!skill) return state;
      return { ...state, overrides: { ...state.overrides, [skill]: action.level } };
    case 'clearOverride':
      return { ...state, overrides: withoutKey(state.overrides, skill) };
    case 'back':
      return state.current === 0 ? { ...state, step: 'choose' } : { ...state, current: state.current - 1 };
    case 'next':
      return state.current >= state.selected.length - 1 ? { ...state, step: 'review' } : { ...state, current: state.current + 1 };
    case 'edit':
      return { ...state, step: 'assess', current: action.index };
    case 'backFromReview':
      return { ...state, step: 'assess', current: Math.max(state.selected.length - 1, 0) };
  }
}

export function currentSkill(state: GuidedSkillsState): string | undefined {
  return state.selected[state.current];
}

export function assessmentOf(state: GuidedSkillsState, skill: string): Assessment {
  return assess(state.answers[skill] ?? {});
}

export function levelOf(state: GuidedSkillsState, skill: string): SkillLevel | undefined {
  return state.overrides[skill] ?? assessmentOf(state, skill).level;
}

export function isOverridden(state: GuidedSkillsState, skill: string): boolean {
  return state.overrides[skill] !== undefined;
}

export function isAssessed(state: GuidedSkillsState, skill: string): boolean {
  return isOverridden(state, skill) || assessmentOf(state, skill).complete;
}

/** The selected skills that have a level, ready to add to the profile. */
export function skillsToAdd(state: GuidedSkillsState): Skill[] {
  return state.selected.flatMap((name) => {
    const level = levelOf(state, name);
    return level === undefined ? [] : [{ name, level }];
  });
}

function addSkill(state: GuidedSkillsState, skill: string): GuidedSkillsState {
  if (state.selected.includes(skill)) return state;
  return { ...state, selected: [...state.selected, skill] };
}

function removeSkill(state: GuidedSkillsState, skill: string): GuidedSkillsState {
  const selected = state.selected.filter((s) => s !== skill);
  return {
    ...state,
    selected,
    step: selected.length === 0 ? 'choose' : state.step,
    current: Math.min(state.current, Math.max(selected.length - 1, 0)),
  };
}

function withoutKey<T>(record: Record<string, T>, key: string | undefined): Record<string, T> {
  if (key === undefined || !(key in record)) return record;
  return Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));
}
