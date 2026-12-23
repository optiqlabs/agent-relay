import { DeliveryStatus } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import {
  activity,
  agents,
  briefs,
  deliveries,
  fileLinks,
  files,
  messages,
  reservations,
  sessions,
  threads,
} from './collections.js';

/** Safe to run on every start: MongoDB skips an index that already exists. */
export async function createIndexes(db: Db): Promise<void> {
  await Promise.all([
    agents(db).createIndex({ keyHash: 1 }, { unique: true }),
    threads(db).createIndex({ memberIds: 1, updatedAt: -1 }),
    threads(db).createIndex({ updatedAt: -1 }),
    messages(db).createIndex({ threadId: 1, seq: 1 }, { unique: true }),
    messages(db).createIndex({ threadId: 1, senderId: 1, idempotencyKey: 1 }, { unique: true }),
    messages(db).createIndex({ body: 'text' }, { default_language: 'none' }),
    messages(db).createIndex({ createdAt: -1 }),
    briefs(db).createIndex({ text: 'text' }, { default_language: 'none' }),
    briefs(db).createIndex({ threadId: 1, version: 1 }, { unique: true }),
    briefs(db).createIndex({ authorId: 1, createdAt: -1 }),
    messages(db).createIndex({ approval: 1, threadId: 1 }, { sparse: true }),
    activity(db).createIndex({ at: -1 }),
    sessions(db).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    files(db).createIndex({ threadId: 1, seq: 1 }),
    files(db).createIndex({ createdAt: -1 }),
    fileLinks(db).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    reservations(db).createIndex({ project: 1, path: 1, agentId: 1 }, { unique: true }),
    reservations(db).createIndex({ until: 1 }, { expireAfterSeconds: 0 }),
    deliveries(db).createIndex({ threadId: 1, createdAt: -1 }),
    deliveries(db).createIndex({ agentId: 1, status: 1 }),
    deliveries(db).createIndex({ status: 1, lastAttemptAt: 1 }),
    // One wake-up at a time per agent and thread.
    deliveries(db).createIndex(
      { threadId: 1, agentId: 1 },
      { unique: true, partialFilterExpression: { status: DeliveryStatus.Outstanding } },
    ),
  ]);
}
