import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { ProfileStoreProvider } from './store/ProfileStore';
import './styles.css';
import './assistant/chat.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <ProfileStoreProvider>
        <App />
      </ProfileStoreProvider>
    </HashRouter>
  </StrictMode>,
);
