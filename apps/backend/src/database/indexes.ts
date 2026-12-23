import type { Db } from 'mongodb';
import { agents, briefs, messages, threads } from './collections.js';

/** Safe to run on every start: MongoDB skips an index that already exists. */
export async function createIndexes(db: Db): Promise<void> {
  await Promise.all([
    agents(db).createIndex({ keyHash: 1 }, { unique: true }),
    threads(db).createIndex({ memberIds: 1, updatedAt: -1 }),
    threads(db).createIndex({ updatedAt: -1 }),
    messages(db).createIndex({ threadId: 1, seq: 1 }, { unique: true }),
    messages(db).createIndex({ threadId: 1, senderId: 1, idempotencyKey: 1 }, { unique: true }),
    messages(db).createIndex({ body: 'text' }, { default_language: 'none' }),
    briefs(db).createIndex({ threadId: 1, version: 1 }, { unique: true }),
  ]);
}
