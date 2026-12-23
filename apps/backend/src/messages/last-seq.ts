import type { Db } from 'mongodb';
import { messages } from '../database/collections.js';

/** The number of the newest message, or 0 for an empty thread. */
export async function lastSeq(db: Db, threadId: string): Promise<number> {
  const newest = await messages(db).findOne(
    { threadId },
    { sort: { seq: -1 }, projection: { seq: 1 } },
  );
  return newest?.seq ?? 0;
}
