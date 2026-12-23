import '@fontsource-variable/google-sans';
import { PrimeReactProvider } from '@primereact/ui/config';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './app';
import { preset } from './theme/preset';
import './theme/theme.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no #root element');

createRoot(root).render(
  <StrictMode>
    <PrimeReactProvider
      theme={{ preset, options: { darkModeSelector: 'none' } }}
      license={import.meta.env.PRIMEREACT_KEY}
    >
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </PrimeReactProvider>
  </StrictMode>,
);
