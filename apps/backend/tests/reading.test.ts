import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ack } from '../src/acks/acks.service.js';
import { updateBrief } from '../src/briefs/briefs.service.js';
import { claimThread } from '../src/claims/claims.service.js';
import { search } from '../src/search/search.service.js';
import { readThread } from '../src/threads/thread-reader.service.js';
import { listInbox } from '../src/threads/threads.service.js';
import { claude, grok, outsider, owner } from './helpers/actors.js';
import { newThread, post, relayDatabase } from './helpers/relay-fixture.js';
import type { TestDatabase } from './helpers/test-database.js';

let database: TestDatabase;
let threadId: string;

beforeAll(async () => {
  database = await relayDatabase();
});
beforeEach(async () => {
  threadId = await newThread(database.db);
});
afterAll(() => database.stop());

const numbers = (page: { messages: { seq: number }[] }) => page.messages.map(({ seq }) => seq);

describe('readThread and ack', () => {
  it('returns the same messages until they are acknowledged', async () => {
    await post(database.db, claude, threadId);
    await post(database.db, claude, threadId);
    expect(numbers(await readThread(database.db, grok, { threadId }))).toEqual([1, 2]);
    expect(numbers(await readThread(database.db, grok, { threadId }))).toEqual([1, 2]);
    await ack(database.db, grok, { threadId, upTo: 2 });
    expect(numbers(await readThread(database.db, grok, { threadId }))).toEqual([]);
  });

  it('leaves out the reader’s own messages, except when paging back', async () => {
    await post(database.db, claude, threadId);
    await post(database.db, grok, threadId);
    expect(numbers(await readThread(database.db, grok, { threadId }))).toEqual([1]);
    expect(numbers(await readThread(database.db, grok, { threadId, before: 3 }))).toEqual([1, 2]);
  });

  it('sends the brief unless the reader holds that version', async () => {
    const page = await readThread(database.db, grok, { threadId });
    expect(page.brief).toEqual({ version: 1, text: 'Write the launch page' });
    const again = await readThread(database.db, grok, { threadId, haveBriefVersion: 1 });
    expect(again).not.toHaveProperty('brief');
  });

  it('refuses an acknowledgment beyond what was read', async () => {
    await post(database.db, claude, threadId);
    await expect(ack(database.db, grok, { threadId, upTo: 1 })).rejects.toMatchObject({
      code: 'invalid',
    });
  });

  it('shows the sender when a message is read and acknowledged', async () => {
    await post(database.db, claude, threadId);
    const status = async () =>
      (await readThread(database.db, claude, { threadId })).receipts[0]?.status;
    expect(await status()).toBe('sent');
    await readThread(database.db, grok, { threadId });
    expect(await status()).toBe('read');
    await ack(database.db, grok, { threadId, upTo: 1 });
    expect(await status()).toBe('acked');
  });

  it('splits 30,000 characters into pages that together hold everything', async () => {
    for (let count = 0; count < 6; count += 1) {
      await post(database.db, claude, threadId, { body: 'x'.repeat(5_000) });
    }
    const first = await readThread(database.db, grok, { threadId });
    expect(numbers(first)).toEqual([1, 2]);
    expect(first.hasMore).toBe(true);
    const second = await readThread(database.db, grok, { threadId, after: 2 });
    const third = await readThread(database.db, grok, { threadId, after: 4 });
    expect([...numbers(second), ...numbers(third)]).toEqual([3, 4, 5, 6]);
    expect(third.hasMore).toBe(false);
  });

  it('returns one oversized message whole', async () => {
    await post(database.db, claude, threadId, { body: 'x'.repeat(20_000) });
    const page = await readThread(database.db, grok, { threadId });
    expect(page.messages[0]?.body).toHaveLength(20_000);
  });

  it('refuses an agent outside the thread', async () => {
    await expect(readThread(database.db, outsider, { threadId })).rejects.toMatchObject({
      code: 'forbidden',
    });
  });

  it('counts unread and unacknowledged messages in the inbox', async () => {
    await post(database.db, claude, threadId);
    const entry = async () =>
      (await listInbox(database.db, grok)).find((thread) => thread.threadId === threadId);
    expect(await entry()).toMatchObject({ unread: 1, unacked: 1 });
    await readThread(database.db, grok, { threadId });
    expect(await entry()).toMatchObject({ unread: 0, unacked: 1 });
    expect(await listInbox(database.db, outsider)).toEqual([]);
  });
});

describe('claimThread', () => {
  it('refuses a second run, even of the same agent, until the claim ends', async () => {
    await post(database.db, claude, threadId, { action: true });
    await claimThread(database.db, grok, { threadId });
    await expect(claimThread(database.db, grok, { threadId })).rejects.toMatchObject({
      code: 'claimed',
    });
    await expect(claimThread(database.db, claude, { threadId })).rejects.toMatchObject({
      code: 'claimed',
    });
    await readThread(database.db, grok, { threadId });
    await ack(database.db, grok, { threadId, upTo: 1 });
    await expect(claimThread(database.db, claude, { threadId })).resolves.toHaveProperty('until');
  });

  it('gives an expired claim to the next run', async () => {
    await claimThread(database.db, grok, { threadId, minutes: 1 });
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 61_000 });
    try {
      await expect(claimThread(database.db, claude, { threadId })).resolves.toHaveProperty('until');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('updateBrief', () => {
  it('needs a claim from an agent and the version that was read', async () => {
    const update = { threadId, expectedVersion: 1, text: 'New goal' };
    await expect(updateBrief(database.db, grok, update)).rejects.toMatchObject({
      code: 'forbidden',
    });
    await claimThread(database.db, grok, { threadId });
    expect(await updateBrief(database.db, grok, update)).toEqual({ version: 2 });
    await expect(updateBrief(database.db, grok, update)).rejects.toMatchObject({ code: 'stale' });
  });

  it('lets only one of two simultaneous updates win', async () => {
    const results = await Promise.allSettled(
      ['a', 'b'].map((text) =>
        updateBrief(database.db, owner, { threadId, expectedVersion: 1, text }),
      ),
    );
    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
  });
});

describe('search', () => {
  it('finds messages only in the agent’s own threads', async () => {
    const body = `${'intro '.repeat(60)}the marmalade decision is final`;
    await post(database.db, claude, threadId, { body });
    const hits = await search(database.db, grok, { query: 'marmalade' });
    expect(hits).toEqual([expect.objectContaining({ threadId, seq: 1 })]);
    expect(hits[0]?.snippet).toContain('marmalade');
    expect(await search(database.db, outsider, { query: 'marmalade' })).toEqual([]);
    expect(await search(database.db, owner, { query: 'marmalade' })).toHaveLength(1);
  });
});
