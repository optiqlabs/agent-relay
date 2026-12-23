import { createMcpHandler } from '@modelcontextprotocol/server';
import type { Hono } from 'hono';
import { authenticate } from '../agents/agents.service.js';
import { MAX_REQUEST_BYTES } from '../constants/limits.js';
import { ActorType } from '../enums/actor-type.enum.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import { buildMcpServer } from './mcp.server.js';

export function registerMcp(app: Hono, deps: Pick<AppDependencies, 'db' | 'relay'>): void {
  app.all('/mcp', async (c) => {
    const agent = await authenticate(deps.db, c.req.header('authorization'));
    if (!agent) {
      return c.json({ error: 'unauthorized' }, 401, { 'WWW-Authenticate': 'Bearer' });
    }

    const handler = createMcpHandler(
      () => buildMcpServer(deps, { type: ActorType.Agent, id: agent._id }),
      { maxRequestBodySize: MAX_REQUEST_BYTES },
    );
    return handler.fetch(c.req.raw);
  });
}
