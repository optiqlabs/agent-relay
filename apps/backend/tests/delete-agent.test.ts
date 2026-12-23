import { AgentKind, type InboxThread } from '@agentrelay/shared';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  authenticate,
  createAgent,
  deleteAgent,
  listAgents,
  rotateKey,
  updateAgent,
} from '../src/agents/agents.service.js';
import { claimThread } from '../src/claims/claims.service.js';
import { deliveries, reservations } from '../src/database/collections.js';
import { listOwnerInbox } from '../src/inbox/inbox.service.js';
import { reservePaths } from '../src/reservations/reservations.service.js';
import { describeThread } from '../src/threads/thread-detail.service.js';
import { readHistory } from '../src/threads/thread-reader.service.js';
import { claude, grok, owner } from './helpers/actors.js';
import { newThread, post, relayDatabase } from './helpers/relay-fixture.js';
import type { TestDatabase } from './helpers/test-database.js';

let database: TestDatabase;
let threadId: string;
let oldKey: string;

beforeAll(async () => {
  database = await relayDatabase();
  const { db } = database;
  oldKey = (await rotateKey(db, 'grok')).key;
  threadId = await newThread(db);
  await claimThread(db, grok, { threadId });
  await reservePaths(db, grok, { project: 'web', paths: ['src'] });
  await deliveries(db).insertOne({
    _id: 'evt_1',
    threadId,
    agentId: 'grok',
    seq: 1,
    status: 'outstanding' as never,
    attempts: 1,
    lastAttemptAt: new Date(),
    createdAt: new Date(),
  });
  await post(db, grok, threadId, { body: 'May I publish?', needsApproval: true });
  await claimThread(db, grok, { threadId, minutes: 1 }).catch(() => undefined);
  await deleteAgent(db, 'grok');
});
afterAll(() => database.stop());

it('ends its key, claims, reservations, wake-ups and open requests', async () => {
  const { db } = database;
  expect(await authenticate(db, `Bearer ${oldKey}`)).toBeNull();
  expect(await reservations(db).countDocuments({ agentId: 'grok' })).toBe(0);
  const { claims, members } = await describeThread(db, threadId);
  expect(claims).toEqual([]);
  expect(members.map(({ id }) => id)).toEqual(['claude']);
  const thread = (await listOwnerInbox(db, {})).threads[0] as InboxThread;
  expect(thread).toMatchObject({ waitingFor: [], silent: [], approvals: 0 });
});

it('keeps its messages and its name', async () => {
  const { messages } = await readHistory(database.db, threadId);
  expect(messages[0]).toMatchObject({ from: 'grok', body: 'May I publish?' });
  const agent = (await listAgents(database.db)).find(({ id }) => id === 'grok');
  expect(agent).toMatchObject({ name: 'grok', deleted: true, revoked: true });
});

it('cannot be written to, changed or restored', async () => {
  const { db } = database;
  await expect(post(db, owner, threadId, { to: ['grok'] })).rejects.toThrow('Cannot send');
  await expect(rotateKey(db, 'grok')).rejects.toThrow('no active agent');
  const profile = { name: 'back', about: '', groups: [], maxJobs: 1 };
  await expect(updateAgent(db, 'grok', profile)).rejects.toThrow('no active agent');
  await expect(deleteAgent(db, 'nobody')).rejects.toThrow('no active agent');
});

it('gives a new agent with the same name an ID of its own', async () => {
  const { db } = database;
  const { agentId, key } = await createAgent(db, { name: 'grok', kind: AgentKind.Grok });
  expect(agentId).toBe('grok-2');
  expect((await authenticate(db, `Bearer ${key}`))?._id).toBe('grok-2');
  await expect(
    describeThread(db, threadId).then(({ members }) => members.map(({ id }) => id)),
  ).resolves.not.toContain('grok-2');
  await expect(post(db, claude, threadId, { to: ['grok-2'] })).rejects.toThrow('Cannot send');
});
