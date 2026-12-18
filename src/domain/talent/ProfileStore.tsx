import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { consultants as seed } from './mock';
import { parseStoredProfiles } from './profileStorage';
import type { Consultant } from './types';
import { TODAY, toISO } from '../../shared/lib/dates';

/**
 * Holds consultant profiles for the session. Starts from the mock data;
 * edits are kept in sessionStorage so they survive a refresh but not a new tab.
 */

const STORAGE_KEY = 'talent-marketplace:consultants:v2';

export type ProfileChanges = Partial<Pick<Consultant, 'skills' | 'goals' | 'about' | 'pastProjects'>>;

interface ProfileStore {
  consultants: Consultant[];
  getConsultant: (id: string) => Consultant | undefined;
  updateConsultant: (id: string, changes: ProfileChanges) => void;
  resetAll: () => void;
  hasEdits: boolean;
}

const Ctx = createContext<ProfileStore | null>(null);

function load(): Consultant[] {
  const stored = parseStoredProfiles(sessionStorage.getItem(STORAGE_KEY));
  if (stored.kind === 'valid') return stored.consultants;
  if (stored.kind === 'invalid') {
    console.warn(`Discarded saved profile edits that no longer match the profile model: ${stored.reason}`);
    sessionStorage.removeItem(STORAGE_KEY);
  }
  return seed;
}

interface ProfileStoreProviderProps {
  children: ReactNode;
}

export function ProfileStoreProvider({ children }: ProfileStoreProviderProps) {
  const [consultants, setConsultants] = useState<Consultant[]>(load);

  useEffect(() => {
    if (consultants === seed) sessionStorage.removeItem(STORAGE_KEY);
    else sessionStorage.setItem(STORAGE_KEY, JSON.stringify(consultants));
  }, [consultants]);

  const getConsultant = useCallback((id: string) => consultants.find((c) => c.id === id), [consultants]);

  const updateConsultant = useCallback((id: string, changes: ProfileChanges) => {
    setConsultants((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...changes, lastUpdated: toISO(TODAY) } : c)),
    );
  }, []);

  const resetAll = useCallback(() => setConsultants(seed), []);

  const value = useMemo(
    () => ({
      consultants,
      getConsultant,
      updateConsultant,
      resetAll,
      hasEdits: consultants !== seed,
    }),
    [consultants, getConsultant, updateConsultant, resetAll],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProfiles(): ProfileStore {
  const v = useContext(Ctx);
  if (!v) throw new Error('useProfiles must be used inside ProfileStoreProvider');
  return v;
}
