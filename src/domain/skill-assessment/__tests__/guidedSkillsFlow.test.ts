import { describe, expect, it } from 'vitest';
import {
  INITIAL_GUIDED_SKILLS,
  currentSkill,
  guidedSkillsReducer,
  isAssessed,
  levelOf,
  skillsToAdd,
  type GuidedSkillsAction,
  type GuidedSkillsState,
} from '../guidedSkillsFlow';

const run = (...actions: GuidedSkillsAction[]): GuidedSkillsState => actions.reduce(guidedSkillsReducer, INITIAL_GUIDED_SKILLS);

const pick = (...skills: string[]): GuidedSkillsAction[] => skills.map((skill) => ({ type: 'toggle', skill }));

const FULL_ANSWERS = { experience: 2, independence: 2, coaching: 0, recency: 0 };

describe('choosing skills', () => {
  it('toggles a skill on and off', () => {
    expect(run(...pick('Figma', 'Research')).selected).toEqual(['Figma', 'Research']);
    expect(run(...pick('Figma', 'Research', 'Figma')).selected).toEqual(['Research']);
  });

  it('adds a typed skill only once', () => {
    expect(run({ type: 'add', skill: 'Figma' }, { type: 'add', skill: 'Figma' }).selected).toEqual(['Figma']);
  });
});

describe('moving through the steps', () => {
  it('starts assessing at the first skill and reviews after the last', () => {
    const assessing = run(...pick('A', 'B'), { type: 'startAssessing' });
    expect(assessing.step).toBe('assess');
    expect(currentSkill(assessing)).toBe('A');
    const second = guidedSkillsReducer(assessing, { type: 'next' });
    expect(currentSkill(second)).toBe('B');
    expect(guidedSkillsReducer(second, { type: 'next' }).step).toBe('review');
  });

  it('goes back to choosing from the first skill', () => {
    expect(run(...pick('A', 'B'), { type: 'startAssessing' }, { type: 'back' }).step).toBe('choose');
  });

  it('goes back from the review to the last skill', () => {
    const state = run(...pick('A', 'B'), { type: 'startAssessing' }, { type: 'next' }, { type: 'next' }, { type: 'backFromReview' });
    expect(state.step).toBe('assess');
    expect(currentSkill(state)).toBe('B');
  });

  it('opens a skill from the review to change it', () => {
    const state = run(...pick('A', 'B', 'C'), { type: 'edit', index: 1 });
    expect(state.step).toBe('assess');
    expect(currentSkill(state)).toBe('B');
  });
});

describe('removing a skill', () => {
  it('keeps the position valid when the last skill is skipped', () => {
    const state = run(...pick('A', 'B'), { type: 'startAssessing' }, { type: 'next' }, { type: 'remove', skill: 'B' });
    expect(state.step).toBe('assess');
    expect(currentSkill(state)).toBe('A');
  });

  it('returns to choosing when no skills are left', () => {
    const state = run(...pick('A'), { type: 'startAssessing' }, { type: 'remove', skill: 'A' });
    expect(state.step).toBe('choose');
    expect(state.selected).toEqual([]);
  });
});

describe('levels', () => {
  it('records answers for the skill being assessed', () => {
    const state = run(...pick('A', 'B'), { type: 'startAssessing' }, { type: 'answer', key: 'experience', value: 2 }, { type: 'next' });
    expect(state.answers).toEqual({ A: { experience: 2 } });
  });

  it('is assessed once all questions are answered or a level is picked by hand', () => {
    const answered = run(...pick('A'), { type: 'startAssessing' }, { type: 'fill', answers: FULL_ANSWERS });
    expect(isAssessed(answered, 'A')).toBe(true);
    const overridden = run(...pick('A'), { type: 'startAssessing' }, { type: 'override', level: 4 });
    expect(isAssessed(overridden, 'A')).toBe(true);
    expect(isAssessed(run(...pick('A')), 'A')).toBe(false);
  });

  it('prefers the level picked by hand and falls back to the suggestion when it is cleared', () => {
    const answered = run(...pick('A'), { type: 'startAssessing' }, { type: 'fill', answers: FULL_ANSWERS });
    const suggested = levelOf(answered, 'A');
    const overridden = guidedSkillsReducer(answered, { type: 'override', level: 4 });
    expect(levelOf(overridden, 'A')).toBe(4);
    expect(levelOf(guidedSkillsReducer(overridden, { type: 'clearOverride' }), 'A')).toBe(suggested);
  });

  it('adds only the skills that have a level', () => {
    const state = run(...pick('A', 'B'), { type: 'startAssessing' }, { type: 'override', level: 3 });
    expect(skillsToAdd(state)).toEqual([{ name: 'A', level: 3 }]);
  });
});
