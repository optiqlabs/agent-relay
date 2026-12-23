import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import type { Db } from 'mongodb';
import { threads } from '../database/collections.js';

const LOCK_MS = 10_000;
const WAIT_MS = 15_000;
const MAX_PAUSE_MS = 50;

/** Runs one change at a time per thread, so message numbers appear in order. */
export async function withThreadLock<T>(
  db: Db,
  threadId: string,
  run: () => Promise<T>,
): Promise<T> {
  const token = randomUUID();
  const deadline = Date.now() + WAIT_MS;

  while (!(await takeLock(db, threadId, token))) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for thread ${threadId}`);
    await sleep(5 + Math.random() * MAX_PAUSE_MS);
  }

  try {
    return await run();
  } finally {
    await threads(db).updateOne({ _id: threadId, 'lock.token': token }, { $unset: { lock: '' } });
  }
}

async function takeLock(db: Db, threadId: string, token: string): Promise<boolean> {
  const now = new Date();
  const result = await threads(db).updateOne(
    { _id: threadId, $or: [{ lock: { $exists: false } }, { 'lock.until': { $lte: now } }] },
    { $set: { lock: { token, until: new Date(now.getTime() + LOCK_MS) } } },
  );
  return result.modifiedCount === 1;
}
