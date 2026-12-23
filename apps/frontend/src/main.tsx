import '@fontsource-variable/google-sans';
import { PrimeReactProvider } from '@primereact/ui/config';
import { domMax, LazyMotion, MotionConfig } from 'motion/react';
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
      <LazyMotion features={domMax} strict>
        <MotionConfig reducedMotion="user" transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </MotionConfig>
      </LazyMotion>
    </PrimeReactProvider>
  </StrictMode>,
);
