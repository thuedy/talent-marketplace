import type { Consultant } from '../talent/types';
import { TODAY, toISO } from '../../shared/lib/dates';
import { chatAnswerSchema, chatResponseSchema, type ChatRequest } from './chatContract';
import { buildRoster } from './roster';
import type { Exchange, Reply } from './types';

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

const answerWithTextSchema = chatAnswerSchema.extend({ text: chatAnswerSchema.shape.text.trim().min(1) });

const unique = (items: string[], max: number) => [...new Set(items)].slice(0, max);

export function buildMessages({ question, history, consultants, viewedPerson }: SmartQuestion): ChatRequest['messages'] {
  const nameOf = (id: string) => consultants.find((c) => c.id === id)?.name;
  const past = history.slice(-MAX_REMEMBERED).flatMap(({ question: asked, reply }) => {
    if (!reply) return [];
    const shown = reply.people.map((p) => nameOf(p.id)).filter(Boolean).join(', ');
    const content = [reply.text, ...reply.ideas, shown && `People shown: ${shown}`].filter(Boolean).join('\n');
    return [
      { role: 'user' as const, content: asked },
      { role: 'assistant' as const, content },
    ];
  });
  const opened = viewedPerson ? `\n\n(I have ${viewedPerson.name}'s profile open.)` : '';
  return [...past, { role: 'user' as const, content: question + opened }];
}

export function toReply(answer: unknown, consultants: Consultant[], fallback: Reply): Reply | undefined {
  const parsed = answerWithTextSchema.safeParse(answer);
  if (!parsed.success) return undefined;
  const { text, peopleIds, ideas, suggestions } = parsed.data;
  const known = new Set(consultants.map((c) => c.id));
  const ids = unique(peopleIds.filter((id) => known.has(id)), MAX_PEOPLE);
  return {
    text,
    people: ids.map((id) => ({ id })),
    notes: [AI_NOTE],
    ideas: unique(ideas, MAX_IDEAS),
    alternatives: [],
    suggestions: unique(suggestions, MAX_SUGGESTIONS),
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
    const body = chatResponseSchema.safeParse(await response.json());
    if (!body.success) return withReason(fallback);
    if (!body.data.success) return withReason(fallback, body.data.error);
    return toReply(body.data.data, q.consultants, fallback) ?? withReason(fallback);
  } catch (e) {
    if (!signal.aborted) console.warn('The chat helper could not be reached', e);
    return withReason(fallback);
  }
}
