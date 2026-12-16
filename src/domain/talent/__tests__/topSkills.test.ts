import { describe, expect, it } from 'vitest';
import { consultants } from '../mock';
import { topSkills } from '../topSkills';

const person = {
  ...consultants[0],
  skills: [
    { name: 'A', level: 2 as const },
    { name: 'B', level: 4 as const },
    { name: 'C', level: 3 as const },
    { name: 'D', level: 1 as const },
  ],
};

describe('topSkills', () => {
  it('shows the strongest skills first', () => {
    expect(topSkills(person, []).map((s) => s.name)).toEqual(['B', 'C', 'A']);
  });

  it('puts skills the user filtered on in front, whatever their level', () => {
    expect(topSkills(person, ['D'], 2).map((s) => s.name)).toEqual(['D', 'B']);
  });
});
