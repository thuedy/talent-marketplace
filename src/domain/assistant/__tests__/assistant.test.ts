import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 15, 10) });
});

import { consultants } from '../../talent/mock';
import { fromToday } from '../../../shared/lib/dates';
import { STARTER_QUESTIONS, ask, askAlternative } from '../answer';
import { parseStartDate } from '../parseDate';
import { normalise } from '../text';
import type { ChatContext, Reply } from '../types';

const askOnce = (message: string, context: ChatContext = {}) => ask(message, consultants, context);
const ids = (r: Reply) => r.people.map((p) => p.id).sort();

function converse(...messages: string[]): Reply {
  return messages.reduce<Reply>((prev, m) => askOnce(m, prev.context), askOnce('hello'));
}

describe('start dates', () => {
  it.each([
    ['free from 15 Jan', '2027-01-15'],
    ['free on January 15th', '2027-01-15'],
    ['free in 5 weeks', fromToday(35)],
    ['free two weeks from now', fromToday(14)],
    ['free next week', '2026-12-21'],
    ['free next month', '2027-01-01'],
    ['free in March', '2027-03-01'],
    ['free in December', '2026-12-15'],
    ['free from 2027-02-03', '2027-02-03'],
  ])('%s', (text, expected) => {
    expect(parseStartDate(normalise(text)).from).toBe(expected);
  });

  it.each(['free until March', 'free before 5 Feb', 'may I see designers', 'free on 31 Feb'])('finds none in "%s"', (text) => {
    expect(parseStartDate(normalise(text)).from).toBeUndefined();
  });
});

describe('finding people', () => {
  it('combines seniority, practice, share and date, as in the README demo', () => {
    const r = askOnce('Senior designers at least 50% free from 22 Jan');
    expect(ids(r)).toEqual(['daniel-okafor', 'lukas-becker', 'maija-korhonen']);
    expect(r.action?.to).toBe('/?practice=Design&seniority=Senior&free=50&from=2027-01-22');
  });

  it('needs every skill and language asked for', () => {
    expect(ids(askOnce('Who knows React and speaks Finnish?'))).toEqual(['mikko-heikkinen', 'oskar-nieminen']);
  });

  it('applies a level to the skill it belongs to', () => {
    expect(ids(askOnce('expert in React'))).toEqual(['mikko-heikkinen']);
    expect(ids(askOnce('React experts'))).toEqual(['mikko-heikkinen']);
  });

  it('separates wanting to learn a skill from having it', () => {
    expect(ids(askOnce('Who wants to learn AWS?'))).toEqual(['leila-haddad', 'ville-salonen']);
    expect(ids(askOnce('Who knows AWS?'))).toEqual(['hannah-schmidt', 'mikko-heikkinen', 'priya-raman']);
  });

  it('points to people who want to grow when nobody has the skill', () => {
    expect(askOnce('Who knows Rust?').text).toContain('Mikko Heikkinen would like to grow in it');
  });

  it('tells the Go language from the verb', () => {
    expect(ids(askOnce('Who wants to learn Go?'))).toEqual(['priya-raman']);
    expect(ids(askOnce('Which React developers are ready to go?'))).toHaveLength(4);
  });

  it('finds people by client, including past projects', () => {
    expect(ids(askOnce('Who has worked with Lumo Health?'))).toEqual(['daniel-okafor', 'maija-korhonen', 'oskar-nieminen']);
  });

  it('searches profile text for other words and says where it found them', () => {
    const r = askOnce('Who has healthcare experience?');
    expect(ids(r)).toEqual(['daniel-okafor', 'maija-korhonen']);
    expect(r.people.find((p) => p.id === 'daniel-okafor')?.reason).toBe('“healthcare” in goals');
    expect(r.action).toBeUndefined();
  });

  it('finds overbooked and absent people', () => {
    expect(ids(askOnce('Who is overbooked?'))).toEqual(['tomas-ferreira']);
    expect(ids(askOnce('Who is on parental leave?'))).toContain('elina-makinen');
  });

  it('limits absences to the period asked about', () => {
    expect(ids(askOnce('Who is on holiday in January?'))).not.toContain('sofia-lindqvist');
  });

  it('puts the strongest first when only skills are asked', () => {
    const r = askOnce('Who is the best at Python?');
    expect(r.people.slice(0, 2).map((p) => p.id).sort()).toEqual(['antti-rantanen', 'chloe-martin']);
    expect(r.people[0].reason).toBe('Python: Expert');
  });

  it('lists everyone on request', () => {
    expect(askOnce('show me everyone').people).toHaveLength(consultants.length);
  });

  it('uses edited profiles', () => {
    const edited = consultants.map((c) => (c.id === 'noah-fischer' ? { ...c, skills: [{ name: 'Rust', level: 2 as const }] } : c));
    expect(ids(ask('Who knows Rust?', edited, {}))).toEqual(['noah-fischer']);
  });
});

describe('wording that is easy to misread', () => {
  it.each(['Who is busy in March?', 'Who is booked in March?', 'Who is unavailable in March?', 'Who is 100% booked in March?'])(
    '%s lists people without free time',
    (message) => {
      const r = askOnce(message);
      expect(ids(r)).toContain('mikko-heikkinen');
      expect(ids(r)).not.toContain('aino-laine');
    },
  );

  it.each(['Who has less than 50% free?', 'Who is 50% booked?'])('%s is declined', (message) => {
    expect(askOnce(message).text).toContain('only check a minimum');
  });

  it('knows machine learning is a skill, not a wish to learn', () => {
    expect(ids(askOnce('Who has machine learning experience?'))).toEqual(['antti-rantanen']);
    expect(ids(askOnce('Who wants to learn machine learning?'))).toEqual(['noah-fischer']);
  });

  it('keeps known and wanted skills apart in one question', () => {
    expect(ids(askOnce('Who knows React and wants to learn Rust?'))).toEqual(['mikko-heikkinen']);
  });

  it('answers a question that starts with thanks', () => {
    expect(askOnce('Thanks! Who is free in January?').people.length).toBeGreaterThan(0);
    expect(askOnce('thanks a lot!').text).toContain('welcome');
  });

  it('looks up client bookings in the period asked about', () => {
    expect(ids(askOnce('Who is booked on Aurora in April?'))).toEqual([]);
    expect(ids(askOnce('Who is booked on Aurora in March?'))).toEqual(['emma-virtanen', 'jonas-berg']);
  });

  it('says when a duration is not used', () => {
    expect(askOnce('Who is free for 6 weeks?').notes[0]).toContain('for 6 weeks');
  });
});

describe('questions about one person', () => {
  it('ignores accents and possessives in names', () => {
    expect(askOnce("what are Tomas's skills?").context).toMatchObject({ personId: 'tomas-ferreira', topic: 'skills' });
  });

  it('checks one skill', () => {
    expect(askOnce('Does Maija know Figma?').text).toContain('level 3 of 4');
    expect(askOnce('Does Maija know React?').text).toContain("doesn't list React");
  });

  it('holds someone to the level asked about', () => {
    expect(askOnce('Is Jonas an expert in React?').text).toContain('Not quite');
  });

  it('answers yes or no about languages and overbooking', () => {
    expect(askOnce('Does Emma speak German?').text).toMatch(/^No, not German/);
    expect(askOnce('Is Tomás overbooked?').text).toMatch(/^Yes/);
    expect(askOnce('Is Priya overbooked in January?').text).toMatch(/^No/);
  });

  it('reads "like to" as a wish, not a comparison', () => {
    expect(askOnce('What would Maija like to work on next?').context.topic).toBe('goals');
  });

  it('finds people like the signed-in user', () => {
    expect(ids(askOnce('Who is similar to me?'))).toContain('maija-korhonen');
    expect(ids(askOnce('Who else has my skills?'))).toContain('maija-korhonen');
  });

  it('reports a name it does not know', () => {
    expect(askOnce('Mika and Maija').notes[0]).toContain('“mika”');
  });

  it('gives the next free time when someone is booked', () => {
    expect(askOnce('Is Maija free now?').text).toContain('60% from 22 Jan');
  });

  it('answers for the signed-in user', () => {
    expect(askOnce('What are my goals?').context.personId).toBe('aino-laine');
  });

  it('suggests alternatives by shared skills, within the limits given', () => {
    const r = askOnce('Who could replace Maija?');
    expect(r.people.slice(0, 2).map((p) => p.id)).toEqual(['aino-laine', 'lukas-becker']);
    expect(ids(r)).not.toContain('maija-korhonen');
    expect(ids(askOnce('Who is similar to Maija in Tampere?'))).toEqual(['aino-laine']);
  });

  it('compares several people', () => {
    expect(ids(askOnce('Compare Maija and Daniel'))).toEqual(['daniel-okafor', 'maija-korhonen']);
  });
});

describe('follow-ups', () => {
  it('narrows the last search', () => {
    expect(ids(converse('senior designers', 'only in Helsinki'))).toEqual(['maija-korhonen']);
    expect(ids(converse('senior designers', 'which of them speak Swedish?'))).toEqual(['maija-korhonen', 'sofia-lindqvist']);
  });

  it('can move the start date back to today', () => {
    expect(converse('Which designers are free in March?', 'Which of them are free now?').text).toContain('from today');
  });

  it('asks who is meant when several people were listed', () => {
    expect(converse('Who is free in March?', 'What are their goals?').text).toContain('Who do you mean?');
    expect(converse('expert in React', 'What are their goals?').context.personId).toBe('mikko-heikkinen');
  });

  it('starts again for a new question', () => {
    expect(ids(converse('senior designers', 'Who knows Kotlin?'))).toEqual(['elina-makinen', 'priya-raman']);
  });

  it('remembers the person and the topic', () => {
    expect(converse('Is Maija free?', 'what are their goals?').context).toMatchObject({ personId: 'maija-korhonen', topic: 'goals' });
    expect(converse("What are Maija's goals?", 'what about Daniel?').context).toMatchObject({ personId: 'daniel-okafor', topic: 'goals' });
  });
});

describe('broad topics', () => {
  it.each(STARTER_QUESTIONS)('opening topic "%s" finds people and uses every word', (topic) => {
    const r = askOnce(topic);
    expect(r.people.length).toBeGreaterThan(0);
    expect(r.notes.join(' ')).not.toContain('I ignored');
  });

  it('keeps a wish to learn a topic as a goal', () => {
    expect(ids(askOnce('Who wants to learn backend development?'))).toEqual(['leila-haddad']);
  });

  it.each([
    ['Design support', 'aino-laine', 'Design practice'],
    ['Agentic AI', 'antti-rantanen', 'machine learning'],
    ['Tech lead', 'mikko-heikkinen', 'senior developers'],
  ])('%s finds the closest people and says how it was read', (topic, expectedId, note) => {
    const r = askOnce(topic);
    expect(ids(r)).toContain(expectedId);
    expect(r.notes[0]).toContain(note);
  });

  it('combines a topic with other conditions', () => {
    expect(ids(askOnce('tech lead in London'))).toEqual(['priya-raman']);
    expect(askOnce('I need a designer and a tech lead next month').people.length).toBeGreaterThan(1);
  });
});

describe('thinking along', () => {
  it('offers ways out when nobody fits, each with a real result', () => {
    const r = askOnce('senior backend developers 100% free in February');
    expect(r.people).toEqual([]);
    expect(r.alternatives.length).toBeGreaterThan(0);
    r.alternatives.forEach((a) => {
      const found = askAlternative(a.criteria, consultants).people.length;
      expect(found).toBeGreaterThan(0);
      expect(a.label).toContain(`(${found})`);
    });
  });

  it('warns when there is no backup', () => {
    expect(askOnce('senior designers in Helsinki').ideas[0]).toContain('no backup');
  });

  it('names people held back only by a tentative booking', () => {
    const r = askOnce('designers 80% free from 1 Feb');
    expect(ids(r)).not.toContain('aino-laine');
    expect(r.ideas.join(' ')).toContain('Aino Laine');
  });

  it('questions seniority when a mid-level person is strong enough', () => {
    expect(askOnce('senior people with React').ideas.join(' ')).toContain('Jonas Berg is mid-level');
  });

  it('picks someone and gives reasons', () => {
    const r = converse('Who knows Python?', 'Who would you pick?');
    expect(r.text).toContain("I'd start with Chloe Martin: Expert in Python and 30% free from today");
    expect(r.people).toHaveLength(2);
  });

  it('argues against its own pick when challenged', () => {
    const r = converse('Who knows Python?', 'Who would you pick?', 'Challenge this choice');
    expect(r.ideas[0]).toContain('Chloe Martin looks strongest, but is only 30% free');
  });

  it('does not recommend someone who is not free', () => {
    expect(askOnce('recommend a UX designer').people).toEqual([{ id: 'daniel-okafor' }]);
    expect(askOnce('recommend someone with Kotlin').text).toContain("wouldn't pick anyone yet");
  });

  it('asks questions back when it knows nothing yet', () => {
    expect(askOnce("let's brainstorm").text).toContain('When does it start?');
  });

  it('proposes a team with nobody in two roles', () => {
    const r = askOnce('I need a senior designer and a React developer with TypeScript from February');
    expect(new Set(ids(r)).size).toBe(r.people.length);
    expect(r.people[0]).toEqual({ id: 'maija-korhonen', reason: 'Senior Designer: first choice' });
    expect(r.people.map((p) => p.reason)).toContain('Developer with React, TypeScript: first choice');
  });
});

describe('being honest about limits', () => {
  it('reports words it could not use', () => {
    expect(askOnce('senior cobol developers').notes[0]).toContain('“cobol”');
  });

  it.each([
    ['designers not in Helsinki', "can't leave people out"],
    ['a designer or a developer', 'one role at a time'],
    ['who is free from 1 Nov', "can't answer for"],
    ['book Maija for 50%', "can't change"],
    ['what is the weather', "didn't understand"],
  ])('%s', (message, expected) => {
    const r = askOnce(message);
    expect(r.text).toContain(expected);
    expect(r.people).toEqual([]);
  });
});
