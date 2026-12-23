import type { Db } from 'mongodb';
import { cursors } from '../database/collections.js';
import type { CursorRecord } from '../interfaces/cursor-record.interface.js';

export async function findCursor(
  db: Db,
  threadId: string,
  readerId: string,
): Promise<Pick<CursorRecord, 'readSeq' | 'ackSeq'>> {
  const cursor = await cursors(db).findOne({ _id: cursorId(threadId, readerId) });
  return cursor ?? { readSeq: 0, ackSeq: 0 };
}

/** Cursors only move forward, so a late request cannot undo a newer one. */
export async function advanceCursor(
  db: Db,
  threadId: string,
  readerId: string,
  { readSeq = 0, ackSeq = 0 }: { readSeq?: number; ackSeq?: number },
): Promise<void> {
  await cursors(db).updateOne(
    { _id: cursorId(threadId, readerId) },
    { $max: { readSeq, ackSeq }, $setOnInsert: { threadId, readerId } },
    { upsert: true },
  );
}

function cursorId(threadId: string, readerId: string): string {
  return `${threadId}:${readerId}`;
}
