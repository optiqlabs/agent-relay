import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const root = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig(({ mode }) => {
  const { PRIMEREACT_KEY = '' } = loadEnv(mode, root, 'PRIMEREACT_KEY');
  if (mode === 'production' && !PRIMEREACT_KEY) {
    console.warn('PRIMEREACT_KEY is not set, so the page will show a licence notice.');
  }
  const backend = 'http://localhost:3000';

  return {
    plugins: [react()],
    define: { 'import.meta.env.PRIMEREACT_KEY': JSON.stringify(PRIMEREACT_KEY) },
    // The content security policy allows files from this site only, not inlined data.
    build: { assetsInlineLimit: 0 },
    server: {
      fs: { allow: [root] },
      proxy: { '/api': backend, '/auth': backend, '/files': backend },
    },
  };
});
