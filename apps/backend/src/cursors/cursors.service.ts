import type { Db } from 'mongodb';
import { OWNER_ID } from '../constants/owner.js';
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

/** Keeps the owner's own message from showing up as unread, unless earlier ones still are. */
export async function skipOwnMessage(db: Db, threadId: string, seq: number): Promise<void> {
  const { readSeq } = await findCursor(db, threadId, OWNER_ID);
  if (readSeq === seq - 1) await advanceCursor(db, threadId, OWNER_ID, { readSeq: seq });
}

function cursorId(threadId: string, readerId: string): string {
  return `${threadId}:${readerId}`;
}
