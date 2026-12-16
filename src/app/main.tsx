import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { ProfileStoreProvider } from '../domain/talent/ProfileStore';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <ProfileStoreProvider>
        <App />
      </ProfileStoreProvider>
    </HashRouter>
  </StrictMode>,
);
