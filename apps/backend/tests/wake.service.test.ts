import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { setWake } from '../src/agents/agents.service.js';
import { claimThread } from '../src/claims/claims.service.js';
import { deliveries } from '../src/database/collections.js';
import type { Actor } from '../src/interfaces/actor.interface.js';
import type { NewMessage } from '../src/interfaces/new-message.interface.js';
import { RelayService } from '../src/relay/relay.service.js';
import { readThread } from '../src/threads/thread-reader.service.js';
import { sweep } from '../src/wake/wake-sweeper.js';
import { newId } from '../src/utils/id.util.js';
import { claude, grok, owner } from './helpers/actors.js';
import { newThread, relayDatabase } from './helpers/relay-fixture.js';
import type { TestDatabase } from './helpers/test-database.js';
import { wakeDependencies } from './helpers/test-relay.js';

const MINUTE = 60_000;
const CLAUDE_URL = 'https://claude.test/fire';
const GROK_URL = 'https://grok.test/hook';

const fetchMock = vi.fn<typeof fetch>();
let database: TestDatabase;
let relay: RelayService;
let threadId: string;

beforeAll(async () => {
  database = await relayDatabase();
  const deps = wakeDependencies(database.db, fetchMock);
  relay = new RelayService(deps);
  await setWake(database.db, deps.masterKey, 'claude', { url: CLAUDE_URL, secret: 'claude-secret' });
  await setWake(database.db, deps.masterKey, 'grok', { url: GROK_URL, secret: 'grok-secret' });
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
const flagged = () => deliveries(database.db).countDocuments({ threadId, status: 'flagged' as never });

describe('waking after a post', () => {
  it('sends Grok only the pointer, with its secret as a Bearer key', async () => {
    await post(claude, { body: 'private text' });
    expect(urls()).toEqual([GROK_URL]);
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer grok-secret' });
    expect(init?.redirect).toBe('manual');
    expect(JSON.parse(init?.body as string)).toEqual({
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

  it('wakes an agent again after another agent’s claim turned it away', async () => {
    await post(owner);
    await relay.claim(claude, { threadId });
    await expect(relay.claim(grok, { threadId })).rejects.toMatchObject({ code: 'claimed' });
    await relay.idle();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await readAndAck(claude, 1);
    expect(urls().slice(2)).toEqual([GROK_URL]);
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
