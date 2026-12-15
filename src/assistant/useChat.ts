import { useState } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { useProfiles } from '../store/ProfileStore';
import { ask, askAlternative } from './answer';
import type { Alternative, ChatContext, Reply } from './types';

export interface Exchange {
  id: number;
  question: string;
  reply: Reply;
}

/** Keeps the conversation going across pages. Opening a profile makes that person the one "they" refers to. */
export function useChat() {
  const { consultants, getConsultant } = useProfiles();
  const { pathname } = useLocation();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [askedOn, setAskedOn] = useState<string | null>(null);

  const viewedId = matchPath('/people/:id/*', pathname)?.params.id;
  const viewedPerson = viewedId ? getConsultant(viewedId) : undefined;

  const add = (question: string, reply: Reply) => {
    setExchanges((prev) => [...prev, { id: prev.length, question, reply }]);
    setAskedOn(pathname);
  };
  const send = (question: string) => {
    const last: ChatContext = exchanges.at(-1)?.reply.context ?? {};
    const justOpenedProfile = viewedPerson && askedOn !== pathname;
    const context = { ...last, personId: justOpenedProfile ? viewedPerson.id : (last.personId ?? viewedPerson?.id) };
    add(question, ask(question, consultants, context));
  };
  const choose = ({ label, criteria }: Alternative) => add(label, askAlternative(criteria, consultants));

  const startNew = () => {
    setExchanges([]);
    setAskedOn(null);
  };

  return { exchanges, send, choose, startNew };
}
