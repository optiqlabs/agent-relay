import { serveStatic } from '@hono/node-server/serve-static';
import type { Hono } from 'hono';

const ONE_YEAR = 'public, max-age=31536000, immutable';

/** Serves the built frontend. Unknown page paths get index.html, so the browser can route them. */
export function registerFrontend(app: Hono, frontendDir: string): void {
  app.get(
    '/assets/*',
    serveStatic({
      root: frontendDir,
      onFound: (_path, c) => c.header('Cache-Control', ONE_YEAR),
    }),
    (c) => c.notFound(),
  );
  app.get('*', serveStatic({ root: frontendDir }));
  app.get('*', serveStatic({ root: frontendDir, path: 'index.html' }));
}
