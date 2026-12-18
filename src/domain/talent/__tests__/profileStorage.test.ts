import { describe, expect, it } from 'vitest';
import { consultants } from '../mock';
import { parseStoredProfiles } from '../profileStorage';

describe('parseStoredProfiles', () => {
  it('reports nothing stored', () => {
    expect(parseStoredProfiles(null)).toEqual({ kind: 'none' });
  });

  it('accepts every mock profile after a round trip through storage', () => {
    expect(parseStoredProfiles(JSON.stringify(consultants))).toEqual({ kind: 'valid', consultants });
  });

  it('rejects text that is not JSON', () => {
    expect(parseStoredProfiles('{not json').kind).toBe('invalid');
  });

  it('rejects profiles saved in an older shape', () => {
    const { pastProjects: _dropped, ...older } = consultants[0];
    expect(parseStoredProfiles(JSON.stringify([older]))).toMatchObject({ kind: 'invalid', reason: expect.stringContaining('pastProjects') });
  });

  it('rejects a skill level outside 1–4', () => {
    const broken = { ...consultants[0], skills: [{ name: 'Figma', level: 7 }] };
    expect(parseStoredProfiles(JSON.stringify([broken])).kind).toBe('invalid');
  });

  it('rejects an empty list, which would leave the app without people', () => {
    expect(parseStoredProfiles('[]').kind).toBe('invalid');
  });
});
