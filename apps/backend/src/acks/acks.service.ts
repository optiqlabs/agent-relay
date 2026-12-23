import { ErrorCode } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { releaseClaim } from '../claims/claims.service.js';
import { advanceCursor, findCursor } from '../cursors/cursors.service.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor } from '../interfaces/actor.interface.js';
import { requireThread } from '../threads/thread-access.js';
import { actorId } from '../utils/actor.util.js';

/** Confirms that every message up to this number is handled, and ends the actor's claim. */
export async function ack(
  db: Db,
  actor: Actor,
  { threadId, upTo }: { threadId: string; upTo: number },
): Promise<void> {
  await requireThread(db, actor, threadId);
  await requireRead(db, actor, threadId, upTo);
  await applyAck(db, actor, threadId, upTo);
}

/** Refuses an acknowledgment of a message the actor has not read. */
export async function requireRead(
  db: Db,
  actor: Actor,
  threadId: string,
  upTo: number,
): Promise<void> {
  const { readSeq } = await findCursor(db, threadId, actorId(actor));
  if (!Number.isInteger(upTo) || upTo < 1 || upTo > readSeq) {
    throw new RelayError(ErrorCode.Invalid, `You have read up to message ${readSeq}, not ${upTo}`);
  }
}

export async function applyAck(
  db: Db,
  actor: Actor,
  threadId: string,
  upTo: number,
): Promise<void> {
  await advanceCursor(db, threadId, actorId(actor), { ackSeq: upTo });
  await releaseClaim(db, actor, threadId);
}
