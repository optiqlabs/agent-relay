import { AgentKind } from '@agentrelay/shared';
import type { Client } from '@modelcontextprotocol/client';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { setWake } from '../src/agents/agent-wake.service.js';
import { createApp } from '../src/app.js';
import { createIndexes } from '../src/database/indexes.js';
import { owner } from './helpers/actors.js';
import { call, connectAgent } from './helpers/mcp-agent.js';
import { testConfig } from './helpers/test-config.js';
import { testDb, type TestDatabase } from './helpers/test-database.js';
import { testRelay } from './helpers/test-relay.js';

interface Page {
  brief: { version: number; text: string };
  messages: { seq: number; body: string }[];
}

let database: TestDatabase;

beforeAll(async () => {
  database = await testDb();
  await createIndexes(database.db);
});
afterAll(() => database.stop());

it('two agents finish three rounds, driven only by their wake-ups, and read nothing twice', async () => {
  const { db } = database;
  const clients = new Map<string, Client>();
  const readBy: Record<string, number[]> = { claude: [], grok: [] };
  const runs: Promise<void>[] = [];

  // Stands in for Claude and Grok: every wake-up starts a new run that remembers nothing.
  const relay = testRelay(db, (url, init) => {
    const agent = new URL(url).hostname.split('.')[0] ?? '';
    const body = JSON.parse(init?.body as string) as { text?: string; thread_id?: string };
    const pointer = body.text ? (JSON.parse(body.text) as typeof body) : body;
    runs.push(run(agent, pointer.thread_id ?? ''));
    return Promise.resolve(new Response('{}'));
  });

  async function run(agent: string, thread_id: string): Promise<void> {
    const client = clients.get(agent);
    if (!client) throw new Error(`Unknown agent ${agent}`);
    expect((await call(client, 'claim_thread', { thread_id })).isError).toBe(false);

    const { data } = await call(client, 'read_thread', { thread_id });
    const { brief, messages } = data as unknown as Page;
    readBy[agent]?.push(...messages.map(({ seq }) => seq));
    const last = messages.at(-1)?.seq ?? 0;

    const text = `${brief.text}\n${agent} handled ${last}`;
    await call(client, 'update_brief', { thread_id, expected_version: brief.version, text });

    const done = last === 6;
    await call(client, 'post_message', {
      thread_id,
      body: `Answer to ${last}`,
      action: !done,
      done,
      ack_up_to: last,
      idempotency_key: `${agent}-${last}`,
    });
  }

  const config = testConfig();
  const app = createApp({ db, config, relay, fetch });
  for (const [name, kind] of [
    ['claude', AgentKind.Claude],
    ['grok', AgentKind.Grok],
  ] as const) {
    clients.set(name, await connectAgent(app, db, name, kind));
    await setWake(db, config.masterKey, name, { url: `https://${name}.test`, secret: 'secret' });
  }

  const claude = clients.get('claude') as Client;
  const opened = await call(claude, 'open_thread', {
    title: 'Job',
    goal: 'Do it',
    members: ['grok'],
  });
  const threadId = opened.data.thread_id as string;
  await relay.post(owner, {
    threadId,
    body: 'Start',
    to: ['claude'],
    action: true,
    idempotencyKey: 'start',
  });

  // Each run may start another one, so wait until no new run appears.
  for (let finished = -1; finished !== runs.length;) {
    finished = runs.length;
    await Promise.all(runs);
    await relay.idle();
  }

  expect(runs).toHaveLength(6);
  // Grok also sees message 1, which was only addressed to Claude.
  expect(readBy).toEqual({ claude: [1, 3, 5], grok: [1, 2, 4, 6] });
  const { data } = await call(claude, 'list_inbox');
  expect(data).toMatchObject({ threads: [{ status: 'done' }] });
  const after = await call(claude, 'read_thread', { thread_id: threadId });
  expect((after.data as unknown as Page).brief.version).toBe(7);

  await Promise.all([...clients.values()].map((client) => client.close()));
});
