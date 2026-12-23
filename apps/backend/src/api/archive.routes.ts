import type { ArchiveStatus } from '@agentrelay/shared';
import { ErrorCode } from '@agentrelay/shared';
import { Hono } from 'hono';
import { RelayError } from '../errors/relay.error.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';

export function archiveRoutes({ archive }: AppDependencies): Hono {
  const app = new Hono();

  app.get('/', async (c) => c.json<ArchiveStatus>(archive ? await archive.status() : {}));

  app.post('/', async (c) => {
    if (!archive) throw new RelayError(ErrorCode.Invalid, 'The archive is not set up');
    await archive.run();
    return c.json(await archive.status());
  });

  return app;
}
