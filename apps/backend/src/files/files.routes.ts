import { ErrorCode } from '@agentrelay/shared';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { handleApiError } from '../api/api.errors.js';
import { MAX_FILE_BYTES, MAX_PARALLEL_UPLOADS } from '../constants/limits.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import { completeUpload, findDownload, findUpload } from './file-links.service.js';
import { requireFileStore } from './files.service.js';

/** Uploads and downloads. The secret in the address stands in for a key or a sign-in. */
export function fileRoutes(deps: AppDependencies): Hono {
  const app = new Hono();
  app.onError(handleApiError);
  app.use(async (c, next) => {
    c.header('Cache-Control', 'no-store');
    await next();
  });

  let uploads = 0;

  app.put(
    '/:token',
    async (c, next) => {
      // Refuses a stranger before reading what they send.
      await findUpload(deps.db, c.req.param('token'));
      if (uploads >= MAX_PARALLEL_UPLOADS) {
        const message = 'Too many uploads at once. Try again in a few seconds.';
        return c.json({ error: 'busy', message }, 429, { 'Retry-After': '5' });
      }
      uploads += 1;
      try {
        return await next();
      } finally {
        uploads -= 1;
      }
    },
    bodyLimit({
      maxSize: MAX_FILE_BYTES,
      onError: (c) =>
        c.json(
          { error: ErrorCode.Invalid, message: `A file has at most ${MAX_FILE_BYTES} bytes` },
          413,
        ),
    }),
    async (c) => {
      const content = new Uint8Array(await c.req.arrayBuffer());
      return c.json(await completeUpload(deps, c.req.param('token'), content), 201);
    },
  );

  app.get('/:token', async (c) => {
    const { _id, name, size } = await findDownload(deps.db, c.req.param('token'));
    const content = await requireFileStore(deps).get(_id);
    // Always a download: a page made by an agent must not run on the relay's own address.
    return c.body(content, 200, {
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(size),
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
    });
  });

  return app;
}
