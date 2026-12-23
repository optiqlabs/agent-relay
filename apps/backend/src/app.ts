import type { Health } from '@agentrelay/shared';
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { apiRoutes } from './api/api.routes.js';
import { authRoutes } from './auth/auth.routes.js';
import { previewHeaders } from './files/file-preview.headers.js';
import { fileRoutes } from './files/files.routes.js';
import { registerFrontend } from './frontend/frontend.routes.js';
import { registerMcp } from './mcp/mcp.routes.js';
import type { AppDependencies } from './interfaces/app-dependencies.interface.js';

export function createApp(deps: AppDependencies): Hono {
  const { db, config } = deps;
  const app = new Hono();

  // Outside the general headers, because those would replace the stricter ones.
  app.use('/api/files/:fileId/preview', previewHeaders);
  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'self'"],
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

  registerMcp(app, deps);
  app.route('/api', apiRoutes(deps));
  app.route('/files', fileRoutes(deps));
  app.route('/auth', authRoutes(deps));

  registerFrontend(app, config.frontendDir);

  return app;
}
