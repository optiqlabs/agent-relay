import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { listActivity } from '../activity/activity.service.js';
import { MAX_REQUEST_BYTES } from '../constants/limits.js';
import { OWNER } from '../constants/owner.js';
import { createDownloadLink } from '../files/file-links.service.js';
import { previewFile } from '../files/file-preview.service.js';
import { listSharedFiles, requireFile, requireFileStore } from '../files/files.service.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import type { AppEnvironment } from '../interfaces/app-environment.interface.js';
import { removeFile } from '../redaction/redaction.service.js';
import { searchAll } from '../search/owner-search.service.js';
import { agentRoutes } from './agents.routes.js';
import { handleApiError } from './api.errors.js';
import { requireOwner, requireSameOrigin } from './api.guards.js';
import * as schemas from './api.schemas.js';
import { check } from './api.validation.js';
import { archiveRoutes } from './archive.routes.js';
import { reservationRoutes } from './reservations.routes.js';
import { sessionRoutes } from './session.routes.js';
import { threadRoutes } from './threads.routes.js';

/** The API behind the web app. Everything except the session check needs the owner's sign-in. */
export function apiRoutes(deps: AppDependencies): Hono<AppEnvironment> {
  const app = new Hono<AppEnvironment>();
  app.onError(handleApiError);
  app.use(async (c, next) => {
    c.header('Cache-Control', 'no-store');
    await next();
  });
  app.use(requireSameOrigin(deps.config.publicUrl));
  app.use(bodyLimit({ maxSize: MAX_REQUEST_BYTES }));

  app.route('/session', sessionRoutes(deps));
  app.use(requireOwner(deps));
  app.route('/threads', threadRoutes(deps));
  app.route('/agents', agentRoutes(deps));
  app.route('/archive', archiveRoutes(deps));
  app.route('/reservations', reservationRoutes(deps));

  app.get('/search', async (c) => {
    const { q, agent } = check(schemas.searchQuery, c.req.query());
    return c.json(await searchAll(deps.db, { query: q, agentId: agent }));
  });

  app.get('/files', async (c) => c.json(await listSharedFiles(deps.db, {})));

  app.get('/files/:fileId/preview', async (c) => previewFile(deps, c.req.param('fileId')));

  app.get('/files/:fileId', async (c) => {
    const file = await requireFile(deps.db, OWNER, c.req.param('fileId'));
    return c.redirect(await createDownloadLink(deps, OWNER, file));
  });

  app.delete('/files/:fileId', async (c) => {
    await removeFile(deps.db, requireFileStore(deps), c.req.param('fileId'));
    return c.body(null, 204);
  });

  app.get('/activity', async (c) => {
    const { before } = check(schemas.activityQuery, c.req.query());
    return c.json(await listActivity(deps.db, before));
  });

  app.all('*', (c) => c.json({ error: 'not_found', message: 'There is no such address' }, 404));

  return app;
}
