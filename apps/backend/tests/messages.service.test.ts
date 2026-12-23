import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { messages, threads } from '../src/database/collections.js';
import { continueThread } from '../src/threads/threads.service.js';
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

describe('postMessage', () => {
  it('numbers 20 simultaneous posts from 1 to 20', async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, () => post(database.db, claude, threadId)),
    );
    const numbers = results.map((result) => result.seq).sort((a, b) => a - b);
    expect(numbers).toEqual(Array.from({ length: 20 }, (_, index) => index + 1));
  });

  it('stores a repeated key once and keeps the first text', async () => {
    const first = await post(database.db, claude, threadId, { idempotencyKey: 'k', body: 'first' });
    const second = await post(database.db, claude, threadId, {
      idempotencyKey: 'k',
      body: 'second',
    });
    expect(first).toMatchObject({ seq: 1, duplicate: false });
    expect(second).toMatchObject({ seq: 1, duplicate: true });
    const stored = await messages(database.db).find({ threadId }).toArray();
    expect(stored.map((message) => message.body)).toEqual(['first']);
  });

  it('refuses a non-member, an unknown recipient and a long body', async () => {
    await expect(post(database.db, outsider, threadId)).rejects.toMatchObject({
      code: 'forbidden',
    });
    await expect(post(database.db, claude, threadId, { to: ['outsider'] })).rejects.toMatchObject({
      code: 'invalid',
    });
    await expect(
      post(database.db, claude, threadId, { body: 'x'.repeat(20_001) }),
    ).rejects.toMatchObject({ code: 'invalid' });
  });

  it('stores nothing when the acknowledgment is refused', async () => {
    await expect(post(database.db, claude, threadId, { ackUpTo: 5 })).rejects.toMatchObject({
      code: 'invalid',
    });
    expect(await messages(database.db).countDocuments({ threadId })).toBe(0);
  });

  it('continues after a crash between saving a message and updating the thread', async () => {
    await post(database.db, claude, threadId, { idempotencyKey: 'k', done: true });
    await threads(database.db).updateOne(
      { _id: threadId },
      { $set: { settledSeq: 0, status: 'open' as never } },
    );
    const retry = await post(database.db, claude, threadId, { idempotencyKey: 'k', done: true });
    expect(retry).toMatchObject({ duplicate: true, status: 'done' });
  });
});

describe('thread status', () => {
  it('pauses on the sixth agent message that asks for action; owner messages do not count', async () => {
    await post(database.db, owner, threadId, { action: true });
    for (let turn = 1; turn <= 5; turn += 1) {
      const sender = turn % 2 ? claude : grok;
      expect((await post(database.db, sender, threadId, { action: true })).status).toBe('open');
    }
    expect((await post(database.db, grok, threadId, { action: true })).status).toBe('paused');

    await continueThread(database.db, threadId);
    expect((await post(database.db, claude, threadId, { action: true })).status).toBe('open');
  });

  it('refuses new posts once a message finishes the thread', async () => {
    expect((await post(database.db, claude, threadId, { done: true })).status).toBe('done');
    await expect(post(database.db, grok, threadId)).rejects.toMatchObject({ code: 'invalid' });
  });
});
