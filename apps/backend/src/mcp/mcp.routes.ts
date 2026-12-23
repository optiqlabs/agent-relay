import { createMcpHandler } from '@modelcontextprotocol/server';
import type { Hono } from 'hono';
import { authenticate } from '../agents/agents.service.js';
import { MAX_REQUEST_BYTES } from '../constants/limits.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import { buildMcpServer } from './mcp.server.js';

export function registerMcp(app: Hono, deps: AppDependencies): void {
  // Claude accepts each address once, so every agent also has an address of its own.
  app.all('/mcp/:agentId?', async (c) => {
    const agent = await authenticate(deps.db, c.req.header('authorization'));
    if (!agent) {
      return c.json({ error: 'unauthorized' }, 401, { 'WWW-Authenticate': 'Bearer' });
    }

    const expected = c.req.param('agentId');
    if (expected && expected !== agent._id) {
      const message = `This address is for ${expected}, but the key belongs to ${agent._id}`;
      return c.json({ error: 'forbidden', message }, 403);
    }

    const handler = createMcpHandler(() => buildMcpServer(deps, agent), {
      maxRequestBodySize: MAX_REQUEST_BYTES,
    });
    return handler.fetch(c.req.raw);
  });
}
