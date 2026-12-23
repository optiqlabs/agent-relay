import type { AgentKind } from '@agentrelay/shared';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import type { Hono } from 'hono';
import type { Db } from 'mongodb';
import { createAgent } from '../../src/agents/agents.service.js';

export interface ToolAnswer {
  isError: boolean;
  data: Record<string, unknown>;
}

/** Adds an agent and connects it to the app's MCP endpoint with its own key. */
export async function connectAgent(
  app: Hono,
  db: Db,
  name: string,
  kind: AgentKind,
): Promise<Client> {
  const { key } = await createAgent(db, { name, kind });
  const client = new Client({ name, version: '1.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(new URL('http://relay.test/mcp'), {
      requestInit: { headers: { Authorization: `Bearer ${key}` } },
      fetch: async (url, init) => app.request(url.toString(), init),
    }),
  );
  return client;
}

export async function call(
  client: Client,
  name: string,
  args: Record<string, unknown> = {},
): Promise<ToolAnswer> {
  const result = await client.callTool({ name, arguments: args });
  const [content] = result.content;
  const data = JSON.parse(content?.type === 'text' ? content.text : '{}') as ToolAnswer['data'];
  return { isError: result.isError ?? false, data };
}
