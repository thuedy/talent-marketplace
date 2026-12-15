import { useRef, useState } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { useProfiles } from '../store/ProfileStore';
import { ask, askAlternative } from './answer';
import { SMART_CHAT_AVAILABLE, askSmart } from './smartReply';
import type { Alternative, ChatContext, Exchange, Reply } from './types';

/** Keeps the conversation going across pages. Opening a profile makes that person the one "they" refers to. */
export function useChat() {
  const { consultants, getConsultant } = useProfiles();
  const { pathname } = useLocation();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [askedOn, setAskedOn] = useState<string | null>(null);
  const inFlight = useRef<AbortController>(null);
  const waiting = exchanges.some((x) => !x.reply);

  const viewedId = matchPath('/people/:id/*', pathname)?.params.id;
  const viewedPerson = viewedId ? getConsultant(viewedId) : undefined;

  const add = (question: string, reply?: Reply) => {
    setExchanges((prev) => [...prev, { id: prev.length, question, reply }]);
    setAskedOn(pathname);
  };
  const askModel = async (question: string, fallback: Reply) => {
    const id = exchanges.length;
    const controller = new AbortController();
    inFlight.current = controller;
    add(question);
    const reply = await askSmart({ question, history: exchanges, consultants, viewedPerson }, fallback, controller.signal);
    if (controller.signal.aborted) return;
    setExchanges((prev) => prev.map((x) => (x.id === id ? { ...x, reply } : x)));
  };
  const send = (question: string) => {
    if (waiting) return;
    const last: ChatContext = exchanges.at(-1)?.reply?.context ?? {};
    const justOpenedProfile = viewedPerson && askedOn !== pathname;
    const context = { ...last, personId: justOpenedProfile ? viewedPerson.id : (last.personId ?? viewedPerson?.id) };
    const ruleBased = ask(question, consultants, context);
    if (SMART_CHAT_AVAILABLE) void askModel(question, ruleBased);
    else add(question, ruleBased);
  };
  const choose = ({ label, criteria }: Alternative) => add(label, askAlternative(criteria, consultants));

  const startNew = () => {
    inFlight.current?.abort();
    setExchanges([]);
    setAskedOn(null);
  };

  return { exchanges, waiting, send, choose, startNew };
}
