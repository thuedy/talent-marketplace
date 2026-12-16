import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { ChatReply } from './ChatReply';
import { STARTER_QUESTIONS } from './answer';
import type { Alternative } from './types';
import { useChat } from './useChat';
import { CloseIcon } from './ChatIcons';

const MAX_QUESTION_LENGTH = 300;
/** Below this width the panel covers the page, so following a link closes it. Matches chat.css. */
const COVERS_PAGE = '(max-width: 520px)';

interface ChatPanelProps {
  chat: ReturnType<typeof useChat>;
  onClose: () => void;
}

export function ChatPanel({ chat, onClose }: ChatPanelProps) {
  const { exchanges, waiting, send, choose, startNew } = chat;
  const [draft, setDraft] = useState('');
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const latestRef = useRef<HTMLDivElement>(null);

  const alternatives = exchanges.at(-1)?.reply?.alternatives ?? [];
  const suggestions = exchanges.length ? (exchanges.at(-1)?.reply?.suggestions ?? []) : STARTER_QUESTIONS;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  // Braces matter: newer browsers return a promise from scrollIntoView, which React would take for a cleanup.
  useEffect(() => {
    latestRef.current?.scrollIntoView({ block: 'start' });
  }, [exchanges.length]);

  const submit = (question: string) => {
    if (waiting || !question.trim()) return;
    send(question.trim());
    setDraft('');
    inputRef.current?.focus();
  };
  const pickAlternative = (alternative: Alternative) => {
    choose(alternative);
    inputRef.current?.focus();
  };
  const onNewChat = () => {
    startNew();
    setDraft('');
    inputRef.current?.focus();
  };
  const onLogClick = (e: MouseEvent) => {
    const followedLink = (e.target as Element).closest('a') !== null;
    if (followedLink && matchMedia(COVERS_PAGE).matches) onClose();
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(draft);
  };

  return (
    <section className="chat-panel" role="dialog" aria-labelledby={titleId} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <header className="chat-head">
        <h2 id={titleId}>Ask about people</h2>
        <div className="chat-head-actions">
          {exchanges.length > 0 && (
            <button className="btn btn-small" onClick={onNewChat}>
              New chat
            </button>
          )}
          <button className="btn btn-small chat-close" onClick={onClose} aria-label="Close" title="Close">
            <CloseIcon />
          </button>
        </div>
      </header>
      <div className={`chat-log${exchanges.length ? '' : ' chat-log-empty'}`} role="log" aria-live="polite" onClick={onLogClick}>
        {exchanges.length === 0 && (
          <p className="muted">Tell me what you need. I'll suggest people, and say so when I see a risk or a better option.</p>
        )}
        {exchanges.map((x) => (
          <div key={x.id} className="chat-exchange" ref={x.id === exchanges.length - 1 ? latestRef : undefined}>
            <p className="chat-question">{x.question}</p>
            {x.reply ? <ChatReply reply={x.reply} /> : <p className="muted chat-waiting">Thinking…</p>}
          </div>
        ))}
        {suggestions.length + alternatives.length > 0 && (
          <div className="chat-suggestions">
            {alternatives.map((a) => (
              <button key={a.label} className="chat-suggestion" onClick={() => pickAlternative(a)}>
                {a.label}
              </button>
            ))}
            {suggestions.map((s) => (
              <button key={s} className="chat-suggestion" onClick={() => submit(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
      <form className="chat-form" onSubmit={onSubmit}>
        <input
          ref={inputRef}
          value={draft}
          maxLength={MAX_QUESTION_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="What do you need help with?"
          aria-label="Your question"
        />
        <button className="btn btn-primary" disabled={waiting || !draft.trim()}>
          Ask
        </button>
      </form>
    </section>
  );
}
