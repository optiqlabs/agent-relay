import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { listReachable } from '../src/agents/agent-directory.service.js';
import { setWake } from '../src/agents/agent-wake.service.js';
import { updateAgent } from '../src/agents/agents.service.js';
import { claimThread } from '../src/claims/claims.service.js';
import { deliveries } from '../src/database/collections.js';
import type { Actor } from '../src/interfaces/actor.interface.js';
import type { NewMessage } from '../src/interfaces/new-message.interface.js';
import { RelayService } from '../src/relay/relay.service.js';
import { readThread } from '../src/threads/thread-reader.service.js';
import { describeThread } from '../src/threads/thread-detail.service.js';
import { openThread } from '../src/threads/threads.service.js';
import { sweep } from '../src/wake/wake-sweeper.js';
import { newId } from '../src/utils/id.util.js';
import { claude, grok, outsider, owner } from './helpers/actors.js';
import { newThread, relayDatabase } from './helpers/relay-fixture.js';
import type { TestDatabase } from './helpers/test-database.js';
import { wakeDependencies } from './helpers/test-relay.js';

const MINUTE = 60_000;
const CLAUDE_URL = 'https://claude.test/fire';
const GROK_URL = 'https://grok.test/hook';
const OTHER_URL = 'https://other.test/hook';

const fetchMock = vi.fn<typeof fetch>();
let database: TestDatabase;
let relay: RelayService;
let threadId: string;

beforeAll(async () => {
  database = await relayDatabase();
  const deps = wakeDependencies(database.db, fetchMock);
  relay = new RelayService(deps);
  await setWake(database.db, deps.masterKey, 'claude', {
    url: CLAUDE_URL,
    secret: 'claude-secret',
  });
  await setWake(database.db, deps.masterKey, 'grok', { url: GROK_URL, secret: 'grok-secret' });
  await setWake(database.db, deps.masterKey, 'outsider', {
    url: OTHER_URL,
    secret: 'other-secret',
  });
});
beforeEach(async () => {
  await Promise.all(
    ['threads', 'deliveries'].map((name) => database.db.collection(name).deleteMany({})),
  );
  fetchMock.mockReset().mockImplementation(() => Promise.resolve(new Response('{}')));
  threadId = await newThread(database.db);
});
afterAll(() => database.stop());

async function post(actor: Actor, message: Partial<NewMessage> = {}) {
  const full = { threadId, body: 'Hello', action: true, idempotencyKey: newId('key'), ...message };
  const result = await relay.post(actor, full);
  await relay.idle();
  return result;
}

async function readAndAck(actor: Actor, upTo: number) {
  await readThread(database.db, actor, { threadId });
  await relay.ack(actor, { threadId, upTo });
  await relay.idle();
}

const sweepAfter = (minutes: number) =>
  sweep(wakeDependencies(database.db, fetchMock), new Date(Date.now() + minutes * MINUTE));

const urls = () => fetchMock.mock.calls.map(([url]) => url);
const lastPointer = () =>
  JSON.parse(fetchMock.mock.lastCall?.[1]?.body as string) as { thread_id: string };
const flagged = () =>
  deliveries(database.db).countDocuments({ threadId, status: 'flagged' as never });

describe('waking after a post', () => {
  it('sends Grok only the pointer, with its secret as a Bearer key', async () => {
    await post(claude, { body: 'private text' });
    expect(urls()).toEqual([GROK_URL]);
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer grok-secret' });
    expect(init?.redirect).toBe('manual');
    expect(JSON.parse(init?.body as string)).toEqual({
      agent: 'grok',
      event_id: expect.stringMatching(/^evt_/) as string,
      thread_id: threadId,
      seq: 1,
    });
  });

  it('sends Claude the pointer as text, with the headers its API needs', async () => {
    await post(grok);
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.headers).toMatchObject({
      Authorization: 'Bearer claude-secret',
      'anthropic-beta': 'experimental-cc-routine-2026-04-01',
      'anthropic-version': '2023-06-01',
    });
    const { text } = JSON.parse(init?.body as string) as { text: string };
    expect(JSON.parse(text)).toMatchObject({ thread_id: threadId, seq: 1 });
  });

  it('wakes both agents once for an owner message', async () => {
    await post(owner);
    expect(urls().sort()).toEqual([CLAUDE_URL, GROK_URL]);
  });

  it('wakes no one for a note or an acknowledgment', async () => {
    await post(claude, { action: false });
    await readAndAck(grok, 1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends one wake for three messages, then one for work that arrived later', async () => {
    await post(claude);
    await post(claude);
    await readThread(database.db, grok, { threadId });
    await post(claude);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await relay.ack(grok, { threadId, upTo: 2 });
    await relay.idle();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await readAndAck(grok, 3);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('lets the next agent claim the thread once the turn is passed', async () => {
    await claimThread(database.db, claude, { threadId });
    await post(claude);
    expect(urls()).toEqual([GROK_URL]);
    await expect(claimThread(database.db, grok, { threadId })).resolves.toHaveProperty('until');
  });

  it('sends one wake when several checks run at the same moment', async () => {
    await Promise.all(Array.from({ length: 5 }, () => post(claude)));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('lets agents that were asked together work at the same time', async () => {
    await post(owner);
    await claimThread(database.db, claude, { threadId });
    await expect(claimThread(database.db, grok, { threadId })).resolves.toHaveProperty('until');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('sends nothing while paused, and the pending wake when the owner continues', async () => {
    for (let turn = 0; turn < 6; turn += 1) {
      await post(claude);
      if (turn < 5) await readAndAck(grok, turn + 1);
    }
    expect(fetchMock).toHaveBeenCalledTimes(5);
    await relay.continueThread(threadId);
    await relay.idle();
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });
});

describe('sweep', () => {
  it('wakes a silent agent once more, then flags it and stops', async () => {
    await post(claude);
    await sweepAfter(14);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await sweepAfter(16);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await flagged()).toBe(0);
    await sweepAfter(32);
    await sweepAfter(60);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await flagged()).toBe(1);
  });

  it('tries a flagged agent again when the owner continues the thread', async () => {
    await post(claude);
    await sweepAfter(16);
    await sweepAfter(32);
    await relay.continueThread(threadId);
    await relay.idle();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(await flagged()).toBe(0);
  });

  it('leaves an agent alone while its claim is live', async () => {
    await post(claude);
    await claimThread(database.db, grok, { threadId, minutes: 60 });
    await sweepAfter(50);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await sweepAfter(61);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('sends a wake that a restart lost', async () => {
    await post(claude);
    await deliveries(database.db).deleteMany({});
    await sweepAfter(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['a refused key', () => Promise.resolve(new Response('', { status: 401 })), 'HTTP 401'],
    ['a network error', () => Promise.reject(new TypeError(GROK_URL)), 'Failed: TypeError'],
  ])('records %s and flags the thread in the end', async (_name, respond, lastResult) => {
    fetchMock.mockImplementation(respond);
    await expect(post(claude)).resolves.toMatchObject({ seq: 1 });
    expect(await deliveries(database.db).findOne({ threadId })).toMatchObject({ lastResult });
    await sweepAfter(16);
    await sweepAfter(32);
    expect(await flagged()).toBe(1);
  });
});

describe('several agents and several threads', () => {
  async function openThreadWith(members: string[]) {
    const thread = { title: 'Job', goal: 'Do it', members };
    return (await openThread(database.db, claude, thread)).threadId;
  }

  it('wakes the asker once, when all agents have answered', async () => {
    threadId = await openThreadWith(['grok', 'outsider']);
    await post(claude, { to: ['grok', 'outsider'] });
    expect(urls().sort()).toEqual([GROK_URL, OTHER_URL]);
    fetchMock.mockClear();

    await readThread(database.db, grok, { threadId });
    await post(grok, { to: ['claude'], ackUpTo: 1 });
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await describeThread(database.db, threadId)).holds).toEqual([
      { agentId: 'claude', reason: 'answers' },
    ]);
    await readThread(database.db, outsider, { threadId });
    await post(outsider, { to: ['claude'], ackUpTo: 1 });
    expect(urls()).toEqual([CLAUDE_URL]);
  });

  it('does not wait for an agent that stays silent', async () => {
    threadId = await openThreadWith(['grok', 'outsider']);
    await post(claude, { to: ['grok', 'outsider'] });
    await readThread(database.db, grok, { threadId });
    await post(grok, { to: ['claude'], ackUpTo: 1 });
    await sweepAfter(16);
    await sweepAfter(32);
    fetchMock.mockClear();
    await sweepAfter(33);
    expect(urls()).toEqual([CLAUDE_URL]);
  });

  it('holds a second job until the first one is handled', async () => {
    await post(claude);
    const first = threadId;
    threadId = await openThreadWith(['grok']);
    await post(claude);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [hold] = (await describeThread(database.db, threadId)).holds;
    expect(hold).toEqual({ agentId: 'grok', reason: 'busy' });

    threadId = first;
    await readAndAck(grok, 1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(lastPointer().thread_id).not.toBe(first);
  });

  it('wakes for two jobs at once when the owner allows it', async () => {
    const profile = { name: 'grok', about: '', groups: ['general'] };
    await updateAgent(database.db, 'grok', { ...profile, maxJobs: 2 });
    await post(claude);
    threadId = await openThreadWith(['grok']);
    await post(claude);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await updateAgent(database.db, 'grok', { ...profile, maxJobs: 1 });
  });

  it('asks an agent to name who must act among several', async () => {
    threadId = await openThreadWith(['grok', 'outsider']);
    await expect(post(claude)).rejects.toMatchObject({ code: 'invalid' });
    await expect(post(claude, { action: false })).resolves.toMatchObject({ seq: 1 });
  });

  it('refuses a claim made with the connector of another agent', async () => {
    await expect(
      claimThread(database.db, claude, { threadId, agentId: 'grok' }),
    ).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('lets agents start threads only within their groups', async () => {
    const profile = { name: 'outsider', about: '', maxJobs: 1 };
    await updateAgent(database.db, 'outsider', { ...profile, groups: ['shop'] });
    await expect(openThreadWith(['outsider'])).rejects.toMatchObject({ code: 'invalid' });
    expect((await listReachable(database.db, claude)).map(({ _id }) => _id)).toEqual(['grok']);
    const mixed = { title: 'Mixed', goal: 'By the owner', members: ['claude', 'outsider'] };
    await expect(openThread(database.db, owner, mixed)).resolves.toHaveProperty('threadId');
    await updateAgent(database.db, 'outsider', { ...profile, groups: ['general'] });
  });
});
