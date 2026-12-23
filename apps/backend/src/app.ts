import type { Health } from '@agentrelay/shared';
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { registerFrontend } from './frontend/frontend.routes.js';
import { registerMcp } from './mcp/mcp.routes.js';
import type { AppDependencies } from './interfaces/app-dependencies.interface.js';

export function createApp({ db, config, relay }: AppDependencies): Hono {
  const app = new Hono();

  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        frameAncestors: ["'none'"],
      },
    }),
  );

  app.get('/healthz', async (c) => {
    try {
      await db.command({ ping: 1 });
      return c.json<Health>({ ok: true });
    } catch {
      return c.json<Health>({ ok: false }, 503);
    }
  });

  registerMcp(app, { db, relay });

  app.all('/api/*', (c) => c.json({ error: 'not_found' }, 404));

  registerFrontend(app, config.frontendDir);

  return app;
}
