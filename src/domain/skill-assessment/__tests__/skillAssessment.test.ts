import { describe, expect, it } from 'vitest';
import { assess } from '../skillAssessment';

describe('assess', () => {
  it('waits for experience and independence before suggesting a level', () => {
    expect(assess({ independence: 3 })).toEqual({ reasons: [], complete: false });
  });

  it('starts from the part someone plays on projects', () => {
    const result = assess({ experience: 3, independence: 2 });
    expect(result.level).toBe(2);
    expect(result.complete).toBe(false);
  });

  it('caps the level by project experience', () => {
    expect(assess({ experience: 0, independence: 4 }).level).toBe(1);
    expect(assess({ experience: 1, independence: 4 }).level).toBe(2);
  });

  it('needs coaching for Strong and shaping practice for Expert', () => {
    expect(assess({ experience: 3, independence: 4, coaching: 0 }).level).toBe(2);
    expect(assess({ experience: 3, independence: 4, coaching: 2 }).level).toBe(4);
    expect(assess({ experience: 3, independence: 4, coaching: 1 }).level).toBe(3);
  });

  it('drops one level when the skill was last used long ago, but never below Basic', () => {
    expect(assess({ experience: 3, independence: 3, coaching: 3, recency: 2 }).level).toBe(2);
    expect(assess({ experience: 0, independence: 1, coaching: 0, recency: 2 }).level).toBe(1);
  });

  it('explains every adjustment, and confirms the level when nothing changed it', () => {
    const capped = assess({ experience: 0, independence: 3, coaching: 0, recency: 0 });
    expect(capped.reasons).toHaveLength(2);
    const confirmed = assess({ experience: 3, independence: 3, coaching: 1, recency: 0 });
    expect(confirmed).toMatchObject({ level: 3, complete: true });
    expect(confirmed.reasons[1]).toMatch(/back up Strong/);
  });
});
