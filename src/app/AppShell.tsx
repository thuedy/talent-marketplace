import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ChatAssistant } from '../domain/assistant/ChatAssistant';
import { ME_ID } from '../domain/talent/mock';
import { useProfiles } from '../domain/talent/ProfileStore';

export function AppShell() {
  const { pathname } = useLocation();
  const { getConsultant, hasEdits, resetAll } = useProfiles();
  const me = getConsultant(ME_ID);
  const onMyProfile = pathname.startsWith(`/people/${ME_ID}`);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true" />
            Talent Marketplace
          </Link>
          <nav className="nav">
            <Link to="/" className={!onMyProfile ? 'active' : ''}>
              People
            </Link>
            <Link to={`/people/${ME_ID}`} className={onMyProfile ? 'active' : ''}>
              My profile
            </Link>
          </nav>
          <div className="topbar-right">
            {hasEdits && (
              <button
                className="btn btn-ghost btn-small"
                onClick={() => {
                  if (confirm('Undo all profile changes made in this session?')) resetAll();
                }}
              >
                Reset demo data
              </button>
            )}
            {me && <span className="signed-in">Signed in as {me.name}</span>}
          </div>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
      <ChatAssistant />
    </div>
  );
}
