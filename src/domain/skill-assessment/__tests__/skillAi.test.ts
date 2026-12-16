import { describe, expect, it } from 'vitest';
import type { Consultant } from '../../talent/types';
import { answersFromAi, describeProfileForAi, pickAiIdeas } from '../skillAi';
import { assess } from '../skillAssessment';

describe('answersFromAi', () => {
  it('turns the chosen words into the answers of the four questions', () => {
    const answers = answersFromAi({
      experience: 'two_to_four_projects',
      independence: 'leads_and_reviews_others',
      coaching: 'coaches_or_runs_trainings',
      recency: 'within_6_months',
      evidence: 'You led audits.',
    });
    expect(answers).toEqual({ experience: 2, independence: 3, coaching: 2, recency: 0 });
    expect(assess(answers).level).toBe(3);
  });

  it('leaves a question unanswered when the description does not say', () => {
    expect(
      answersFromAi({ experience: 'unclear', independence: 'contributes_with_guidance', coaching: 'unclear', recency: 'unclear', evidence: '' }),
    ).toEqual({ independence: 1 });
  });
});

describe('pickAiIdeas', () => {
  const ideas = [
    { name: 'Figma', reason: 'Already listed in other words' },
    { name: ' Accessibility ', reason: ' Used on Customer portal ' },
    { name: 'accessibility', reason: 'Twice' },
    { name: '', reason: 'No name' },
    { name: 'Journey mapping', reason: 'Fits your goal' },
  ];

  it('drops skills already on the profile, repeats and blanks, and tidies the text', () => {
    expect(pickAiIdeas(ideas, ['figma'])).toEqual([
      { name: 'Accessibility', reason: 'Used on Customer portal' },
      { name: 'Journey mapping', reason: 'Fits your goal' },
    ]);
  });

  it('drops names too long to be a skill', () => {
    expect(pickAiIdeas([{ name: 'A'.repeat(61), reason: 'x' }], [])).toEqual([]);
  });

  it('keeps at most the given number', () => {
    expect(pickAiIdeas(ideas, [], 1)).toEqual([{ name: 'Figma', reason: 'Already listed in other words' }]);
  });
});

describe('describeProfileForAi', () => {
  it('gives the model the work history and goals, but no contact or booking details', () => {
    const person = {
      id: 'aino',
      name: 'Aino Laine',
      role: 'Service Designer',
      seniority: 'Mid',
      practice: 'Design',
      location: 'Tampere',
      languages: ['Finnish'],
      skills: [{ name: 'Figma', level: 3 }],
      goals: { skillsToGrow: ['Workshops'], preferredNextProject: 'Customer contact' },
      pastProjects: [{ name: 'Portal', client: 'Helio', role: 'Designer', start: '2026-01-01', end: '2026-06-30', summary: 'Ran interviews.' }],
      lastUpdated: '2026-12-01',
    } satisfies Consultant;
    const profile = JSON.parse(describeProfileForAi(person));
    expect(profile).toMatchObject({ role: 'Service Designer', practice: 'Design', skills: [{ name: 'Figma', level: 'Strong' }] });
    expect(profile.pastProjects[0]).toMatchObject({ name: 'Portal', summary: 'Ran interviews.' });
    expect(profile.goals.skillsToGrow).toEqual(['Workshops']);
    expect(JSON.stringify(profile)).not.toContain('Aino');
  });
});
