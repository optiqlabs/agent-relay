import type { InboxPage, MessagePage, SearchResults, ThreadDetail } from '@agentrelay/shared';
import type { Hono } from 'hono';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { setWake } from '../src/agents/agent-wake.service.js';
import { createApp } from '../src/app.js';
import { RelayService } from '../src/relay/relay.service.js';
import { readThread } from '../src/threads/thread-reader.service.js';
import { agents } from '../src/database/collections.js';
import { sweep } from '../src/wake/wake-sweeper.js';
import { claude, grok } from './helpers/actors.js';
import { newThread, post, relayDatabase } from './helpers/relay-fixture.js';
import { testConfig } from './helpers/test-config.js';
import type { TestDatabase } from './helpers/test-database.js';
import { github, signInOwner } from './helpers/test-owner.js';
import { wakeDependencies } from './helpers/test-relay.js';

const fetchMock = vi.fn<typeof fetch>();
let database: TestDatabase;
let app: Hono;
let relay: RelayService;
let send: Awaited<ReturnType<typeof signInOwner>>;
let threadId: string;

beforeAll(async () => {
  database = await relayDatabase();
  const { db } = database;
  const deps = wakeDependencies(db, fetchMock);
  relay = new RelayService(deps);
  app = createApp({ db, config: testConfig({ github }), relay, fetch: fetchMock });
  await setWake(db, deps.masterKey, 'claude', { url: 'https://claude.test', secret: 's' });
  await setWake(db, deps.masterKey, 'grok', { url: 'https://grok.test', secret: 's' });
  // The threads of these tests must not wait for each other.
  await agents(db).updateMany({}, { $set: { maxJobs: 20 } });
  send = await signInOwner(app, db);
});
beforeEach(async () => {
  fetchMock.mockReset().mockImplementation(() => Promise.resolve(new Response('{}')));
  threadId = await newThread(database.db);
});
afterAll(() => database.stop());

async function get<T>(path: string): Promise<T> {
  const response = await send('GET', path);
  expect(response.status).toBe(200);
  return (await response.json()) as T;
}

const inboxIds = async (query: string) =>
  (await get<InboxPage>(`/api/threads?${query}`)).threads.map((thread) => thread.threadId);

const ask = () =>
  post(database.db, claude, threadId, { body: 'May I publish?', needsApproval: true });

describe('access', () => {
  it.each(['/threads', '/agents', '/search?q=a', '/activity', '/other'])(
    'needs a sign-in for %s',
    async (path) => {
      expect((await app.request(`/api${path}`)).status).toBe(401);
    },
  );

  it('does not accept an agent key', async () => {
    const response = await app.request('/api/threads', {
      headers: { Authorization: 'Bearer arl_x' },
    });
    expect(response.status).toBe(401);
  });

  it.each([undefined, 'https://evil.test'])('refuses a change from origin %s', async (origin) => {
    const response = await app.request('/api/session', {
      method: 'DELETE',
      headers: origin ? { Origin: origin } : {},
    });
    expect(response.status).toBe(403);
  });
});

describe('threads', () => {
  it('opens a thread, sends a message and wakes only its recipient', async () => {
    const opened = await send('POST', '/api/threads', {
      title: 'Names',
      goal: 'Pick one',
      members: ['claude', 'grok'],
    });
    expect(opened.status).toBe(201);
    const { threadId: id } = (await opened.json()) as { threadId: string };
    const sent = await send('POST', `/api/threads/${id}/messages`, {
      body: 'Start',
      to: ['claude'],
      action: true,
      idempotencyKey: 'a',
    });
    expect(await sent.json()).toMatchObject({ seq: 1, status: 'open' });
    await relay.idle();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['https://claude.test']);

    const detail = await get<ThreadDetail>(`/api/threads/${id}`);
    expect(detail).toMatchObject({
      title: 'Names',
      brief: { version: 1, text: 'Pick one' },
      limits: { turns: 6 },
      used: { turns: 0, tokens: 0 },
      wakeUps: [{ agentId: 'claude', seq: 1, status: 'outstanding', lastResult: 'HTTP 200' }],
    });
  });

  it('pages back through messages', async () => {
    for (let count = 0; count < 3; count += 1) {
      await post(database.db, claude, threadId, { body: 'x'.repeat(7_000) });
    }
    const newest = await get<MessagePage>(`/api/threads/${threadId}/messages`);
    expect(newest).toMatchObject({ messages: [{ seq: 3 }], hasMore: true });
    const older = await get<MessagePage>(`/api/threads/${threadId}/messages?before=3`);
    expect(older).toMatchObject({ messages: [{ seq: 2 }], hasMore: true });
  });

  it.each([
    ['/api/threads/thr_none', 404],
    ['/api/threads/thr_none/messages', 404],
    ['/api/threads?filter=wrong', 400],
    ['/api/threads?before=yesterday', 400],
  ])('answers %s with %d', async (path, status) => {
    expect((await send('GET', path)).status).toBe(status);
  });

  it('pauses wake-ups until the thread is continued', async () => {
    expect((await send('POST', `/api/threads/${threadId}/pause`)).status).toBe(204);
    expect((await send('POST', `/api/threads/${threadId}/pause`)).status).toBe(400);
    await relay.post(claude, { threadId, body: 'Go', action: true, idempotencyKey: 'p' });
    await relay.idle();
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await send('POST', `/api/threads/${threadId}/continue`)).status).toBe(204);
    await relay.idle();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('saves a brief and refuses a stale one', async () => {
    const save = () =>
      send('PUT', `/api/threads/${threadId}/brief`, { expectedVersion: 1, text: 'New' });
    expect((await save()).status).toBe(200);
    expect((await save()).status).toBe(409);
    expect(await get(`/api/threads/${threadId}/briefs`)).toMatchObject([
      { version: 2, text: 'New', author: 'owner' },
      { version: 1, author: 'claude' },
    ]);
  });
});

describe('inbox filters', () => {
  it('lists a thread as unread until the owner reads it', async () => {
    expect(await inboxIds('filter=unread')).not.toContain(threadId);
    await post(database.db, claude, threadId);
    expect(await inboxIds('filter=unread')).toContain(threadId);
    await send('PUT', `/api/threads/${threadId}/read`, { seq: 99 });
    expect(await inboxIds('filter=unread')).not.toContain(threadId);
    await post(database.db, claude, threadId);
    expect(await inboxIds('filter=unread')).toContain(threadId);
  });

  it('does not count the owner’s own message as unread', async () => {
    const body = { body: 'Hi', to: [], action: false, idempotencyKey: 'own' };
    await send('POST', `/api/threads/${threadId}/messages`, body);
    expect(await inboxIds('filter=unread')).not.toContain(threadId);
  });

  it('lists agents that have not answered, then those that never did', async () => {
    await relay.post(claude, { threadId, body: 'Go', action: true, idempotencyKey: 'w' });
    await relay.idle();
    expect(await inboxIds('filter=waiting')).toContain(threadId);
    for (const minutes of [16, 32]) {
      await sweep(
        wakeDependencies(database.db, fetchMock),
        new Date(Date.now() + minutes * 60_000),
      );
    }
    expect(await inboxIds('filter=waiting')).not.toContain(threadId);
    const { threads } = await get<InboxPage>('/api/threads?filter=flagged');
    expect(threads.find((thread) => thread.threadId === threadId)).toMatchObject({
      silent: ['grok'],
      lastMessage: { from: 'claude', snippet: 'Go' },
    });
  });

  it('lists the threads of one agent', async () => {
    expect(await inboxIds('agent=grok')).toContain(threadId);
    expect(await inboxIds('agent=outsider')).toEqual([]);
  });
});

describe('approvals', () => {
  it('asks the owner alone, then wakes the agent with the answer', async () => {
    await ask();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await inboxIds('filter=approval')).toContain(threadId);

    const path = `/api/threads/${threadId}/messages/1/decision`;
    expect((await send('POST', path, { approved: true, note: 'Today' })).status).toBe(201);
    await relay.idle();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['https://claude.test']);
    const { messages } = await readThread(database.db, claude, { threadId });
    expect(messages).toMatchObject([
      { from: 'owner', to: ['claude'], body: 'Approved: your request in message 1.\n\nToday' },
    ]);
    expect(await inboxIds('filter=approval')).not.toContain(threadId);

    expect(await (await send('POST', path, { approved: true })).json()).toMatchObject({
      seq: 2,
      duplicate: true,
    });
    expect((await send('POST', path, { approved: false })).status).toBe(400);
  });

  it('refuses a decision on an ordinary message', async () => {
    await post(database.db, claude, threadId);
    const path = `/api/threads/${threadId}/messages/1/decision`;
    expect((await send('POST', path, { approved: true })).status).toBe(404);
  });
});

describe('limits', () => {
  it('pauses a thread that has sent agents too many tokens', async () => {
    const path = `/api/threads/${threadId}/limits`;
    expect((await send('PUT', path, { turns: 6, tokens: 1_000 })).status).toBe(204);
    expect((await send('PUT', path, { turns: 0, tokens: 1 })).status).toBe(400);
    await post(database.db, claude, threadId, { body: 'x'.repeat(8_000) });
    await readThread(database.db, grok, { threadId });
    expect((await post(database.db, grok, threadId, { action: true })).status).toBe('paused');
    await send('POST', `/api/threads/${threadId}/continue`);
    expect(await get<ThreadDetail>(`/api/threads/${threadId}`)).toMatchObject({
      status: 'open',
      used: { turns: 0, tokens: 0 },
    });
  });
});

describe('agents, search and activity', () => {
  it('adds, wakes, rotates and revokes an agent', async () => {
    const added = await send('POST', '/api/agents', { name: 'helper', kind: 'grok' });
    expect(await added.json()).toMatchObject({ key: expect.stringMatching(/^arl_/) as string });
    const target = { url: 'https://helper.test', secret: 'hidden-secret' };
    expect((await send('PUT', '/api/agents/helper/wake', target)).status).toBe(204);
    expect((await send('POST', '/api/agents/helper/key')).status).toBe(201);
    expect((await send('POST', '/api/agents/helper/wake/test')).status).toBe(200);
    expect(fetchMock.mock.lastCall?.[0]).toBe('https://helper.test');
    const renamed = { name: 'Helper Bot', about: 'Checks facts', groups: ['general'], maxJobs: 1 };
    expect((await send('PUT', '/api/agents/helper', renamed)).status).toBe(204);
    expect(JSON.stringify(await get('/api/agents'))).not.toMatch(/hidden-secret|keyHash/);
    expect((await send('POST', '/api/agents/helper/revoke')).status).toBe(204);
    expect(await get('/api/agents')).toContainEqual(
      expect.objectContaining({ id: 'helper', name: 'Helper Bot', revoked: true }),
    );
    expect((await send('DELETE', '/api/agents/helper')).status).toBe(204);

    const log = await get<{ event: string; target: string }[]>('/api/activity');
    expect(log.filter(({ target: name }) => name === 'helper').map(({ event }) => event)).toEqual([
      'agent_deleted',
      'agent_revoked',
      'agent_changed',
      'wake_tested',
      'key_rotated',
      'wake_changed',
      'agent_added',
    ]);
  });

  it('finds a message with its thread title', async () => {
    await post(database.db, claude, threadId, { body: 'The rhubarb plan' });
    const hit = { threadId, title: 'Launch page', from: 'claude', seq: 1 };
    for (const query of ['rhubarb', 'rhub', 'plan+rhubarb', 'rhubarb&agent=grok']) {
      expect(await get(`/api/search?q=${query}`)).toMatchObject({ messages: [hit] });
    }
    for (const query of ['rhubarb+missing', 'ubarb', 'rhubarb&agent=nobody', '%22%2B%28']) {
      expect(await get(`/api/search?q=${query}`)).toMatchObject({ messages: [] });
    }
  });

  it('finds a thread by its title or its brief', async () => {
    for (const query of ['laun+pa', 'write']) {
      const { threads } = await get<SearchResults>(`/api/search?q=${query}`);
      expect(threads).toContainEqual(expect.objectContaining({ threadId, title: 'Launch page' }));
    }
  });
});
