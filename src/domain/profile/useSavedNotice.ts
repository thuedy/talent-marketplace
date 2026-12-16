import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const NOTICE_MS = 4000;
const DEFAULT_MESSAGE = 'Your profile was updated.';

interface SavedState {
  saved?: boolean;
  savedMessage?: string;
  listSearch?: string;
}

/** The message to show once after a save (or null), clearing the flag so a refresh doesn't show it again. */
export function useSavedNotice(state: SavedState): string | null {
  const location = useLocation();
  const navigate = useNavigate();
  const [showSaved, setShowSaved] = useState(Boolean(state.saved));
  const [message] = useState(state.savedMessage ?? DEFAULT_MESSAGE);

  useEffect(() => {
    if (!state.saved) return;
    navigate(location.pathname, { replace: true, state: { listSearch: state.listSearch } });
    const timer = setTimeout(() => setShowSaved(false), NOTICE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return showSaved ? message : null;
}
