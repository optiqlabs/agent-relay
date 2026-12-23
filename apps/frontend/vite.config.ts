import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('../..', import.meta.url));
const backend = 'http://localhost:3000';

export default defineConfig({
  plugins: [react()],
  // The content security policy allows files from this site only, not inlined data.
  build: { assetsInlineLimit: 0 },
  server: {
    fs: { allow: [root] },
    proxy: { '/api': backend, '/auth': backend, '/files': backend },
  },
});
