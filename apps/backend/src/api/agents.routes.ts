import { Hono } from 'hono';
import {
  createAgent,
  listAgents,
  revokeAgent,
  rotateKey,
  setWake,
} from '../agents/agents.service.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import * as schemas from './api.schemas.js';
import { readJson } from './api.validation.js';

export function agentRoutes({ db, config }: AppDependencies): Hono {
  const app = new Hono();

  app.get('/', async (c) => c.json(await listAgents(db)));

  app.post('/', async (c) => {
    return c.json(await createAgent(db, await readJson(c, schemas.newAgentBody)), 201);
  });

  app.post('/:agentId/key', async (c) => c.json(await rotateKey(db, c.req.param('agentId')), 201));

  app.put('/:agentId/wake', async (c) => {
    const target = await readJson(c, schemas.wakeBody);
    await setWake(db, config.masterKey, c.req.param('agentId'), target);
    return c.body(null, 204);
  });

  app.delete('/:agentId', async (c) => {
    await revokeAgent(db, c.req.param('agentId'));
    return c.body(null, 204);
  });

  return app;
}
