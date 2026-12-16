import { describe, expect, it } from 'vitest';
import { matchSkills } from '../skillMatches';

const catalog = ['Accessibility', 'Data analysis', 'Data engineering', 'Figma', 'Metadata design', 'Research'];

describe('matchSkills', () => {
  it('finds nothing until something is typed', () => {
    expect(matchSkills(catalog, '   ', [])).toEqual([]);
  });

  it('matches any part of the name, ignoring case and extra spaces', () => {
    expect(matchSkills(catalog, '  DATA ', [])).toEqual(['Data analysis', 'Data engineering', 'Metadata design']);
  });

  it('lists names that start with the search first', () => {
    expect(matchSkills(['Metadata design', 'Data analysis'], 'data', [])).toEqual(['Data analysis', 'Metadata design']);
  });

  it('leaves out skills already on the profile', () => {
    expect(matchSkills(catalog, 'data', ['data analysis'])).toEqual(['Data engineering', 'Metadata design']);
  });

  it('shows at most the given number of matches', () => {
    expect(matchSkills(catalog, 'a', [], 2)).toHaveLength(2);
  });
});
