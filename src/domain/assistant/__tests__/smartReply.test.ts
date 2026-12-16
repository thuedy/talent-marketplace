import { afterEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 15, 10) });
});

import { consultants } from '../../talent/mock';
import { freeShare } from '../../availability/availability';
import { dayOffset } from '../../../shared/lib/dates';
import { ask } from '../answer';
import { buildRoster, freeByStartDate } from '../roster';
import { askSmart, buildMessages, toReply } from '../smartReply';

const [first, second] = consultants;
const fallback = ask('Tech lead', consultants, {});
const answer = { text: 'Try them.', peopleIds: [first.id], ideas: ['Book early'], suggestions: ['Who else?'] };
const askHelper = () => askSmart({ question: 'Tech lead', history: [], consultants }, fallback, new AbortController().signal);

afterEach(() => vi.unstubAllGlobals());

describe('people data for the model', () => {
  it('covers everyone', () => {
    const roster = JSON.parse(buildRoster(consultants)) as { id: string }[];
    expect(roster.map((p) => p.id)).toEqual(consultants.map((c) => c.id));
  });

  it('gives the same availability as the rest of the app', () => {
    for (const { id } of consultants) {
      for (const { from, to, freePercent } of freeByStartDate(id)) {
        expect([freeShare(id, dayOffset(from)), freeShare(id, dayOffset(to))]).toEqual([freePercent, freePercent]);
      }
    }
  });
});

describe('model answers', () => {
  it('drops people who do not exist and repeats', () => {
    const reply = toReply({ ...answer, peopleIds: ['made-up', first.id, first.id] }, consultants, fallback);
    expect(reply?.people).toEqual([{ id: first.id }]);
    expect(reply?.context.personId).toBe(first.id);
  });

  it.each([null, {}, { ...answer, text: ' ' }, { ...answer, ideas: 'none' }])('rejects %j', (bad) => {
    expect(toReply(bad, consultants, fallback)).toBeUndefined();
  });

  it('sends the conversation, who was shown and the open profile', () => {
    const reply = { ...fallback, text: 'Here.', ideas: [], people: [{ id: first.id }] };
    const messages = buildMessages({ question: 'And now?', history: [{ id: 0, question: 'Hi', reply }], consultants, viewedPerson: second });
    expect(messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
    expect(messages[1].content).toContain(first.name);
    expect(messages[2].content).toContain(second.name);
  });
});

describe('askSmart', () => {
  it('uses the model answer', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ success: true, data: answer }));
    expect((await askHelper()).text).toBe('Try them.');
  });

  it('falls back to the rules and says why', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ success: false, error: 'no_key' }, { status: 502 }));
    const reply = await askHelper();
    expect(reply.people).toEqual(fallback.people);
    expect(reply.notes.at(-1)).toContain('no key yet');
  });

  it('falls back when the helper cannot be reached', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('offline')));
    expect((await askHelper()).people).toEqual(fallback.people);
  });
});
