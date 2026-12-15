import type { Consultant } from '../data/types';
import { TODAY, toISO } from '../lib/dates';
import { buildRoster } from './roster';
import type { Exchange, Reply } from './types';

/** The helper that holds the key is part of the dev server, so a deployed site answers with rules only. */
export const SMART_CHAT_AVAILABLE = import.meta.env.DEV;

const MAX_REMEMBERED = 8;
const MAX_PEOPLE = 6;
const MAX_IDEAS = 3;
const MAX_SUGGESTIONS = 3;
const AI_NOTE = 'Written by AI. Check the profile before you decide.';

const REASONS: Record<string, string> = {
  no_key: 'The AI has no key yet',
  bad_key: "OpenRouter didn't accept the key",
  no_credit: 'The OpenRouter account is out of credit',
  refused: 'OpenRouter refused the request, possibly because of a spending limit',
  busy: 'The AI is busy right now',
};

export interface SmartQuestion {
  question: string;
  history: Exchange[];
  consultants: Consultant[];
  viewedPerson?: Consultant;
}

interface Answer {
  text: string;
  peopleIds: string[];
  ideas: string[];
  suggestions: string[];
}

const isTextList = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

function isAnswer(v: unknown): v is Answer {
  const a = (v ?? {}) as Partial<Answer>;
  return typeof a.text === 'string' && a.text.trim() !== '' && [a.peopleIds, a.ideas, a.suggestions].every(isTextList);
}

const unique = (items: string[], max: number) => [...new Set(items)].slice(0, max);

export function buildMessages({ question, history, consultants, viewedPerson }: SmartQuestion) {
  const nameOf = (id: string) => consultants.find((c) => c.id === id)?.name;
  const past = history.slice(-MAX_REMEMBERED).flatMap(({ question: asked, reply }) => {
    if (!reply) return [];
    const shown = reply.people.map((p) => nameOf(p.id)).filter(Boolean).join(', ');
    const content = [reply.text, ...reply.ideas, shown && `People shown: ${shown}`].filter(Boolean).join('\n');
    return [{ role: 'user', content: asked }, { role: 'assistant', content }];
  });
  const opened = viewedPerson ? `\n\n(I have ${viewedPerson.name}'s profile open.)` : '';
  return [...past, { role: 'user', content: question + opened }];
}

export function toReply(answer: unknown, consultants: Consultant[], fallback: Reply): Reply | undefined {
  if (!isAnswer(answer)) return undefined;
  const known = new Set(consultants.map((c) => c.id));
  const ids = unique(answer.peopleIds.filter((id) => known.has(id)), MAX_PEOPLE);
  return {
    text: answer.text.trim(),
    people: ids.map((id) => ({ id })),
    notes: [AI_NOTE],
    ideas: unique(answer.ideas, MAX_IDEAS),
    alternatives: [],
    suggestions: unique(answer.suggestions, MAX_SUGGESTIONS),
    context: ids.length === 1 ? { ...fallback.context, personId: ids[0] } : fallback.context,
  };
}

function withReason(fallback: Reply, code?: string): Reply {
  const reason = REASONS[code ?? ''] ?? "The AI didn't answer";
  return { ...fallback, notes: [...fallback.notes, `${reason}, so this answer comes from the built-in rules.`] };
}

/** Asks the language model, and gives the rule-based answer when that fails. */
export async function askSmart(q: SmartQuestion, fallback: Reply, signal: AbortSignal): Promise<Reply> {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({ today: toISO(TODAY), roster: buildRoster(q.consultants), messages: buildMessages(q) }),
    });
    const { answer, error } = (await response.json()) as { answer?: unknown; error?: string };
    return toReply(answer, q.consultants, fallback) ?? withReason(fallback, error);
  } catch (e) {
    if (!signal.aborted) console.warn('The chat helper could not be reached', e);
    return withReason(fallback);
  }
}
