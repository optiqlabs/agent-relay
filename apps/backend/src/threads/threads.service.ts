import { ErrorCode, ThreadStatus, type ThreadSummary } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { saveFirstBrief } from '../briefs/briefs.service.js';
import { INBOX_SIZE, MAX_BRIEF_LENGTH, MAX_TITLE_LENGTH, TURN_LIMIT } from '../constants/limits.js';
import { findCursor } from '../cursors/cursors.service.js';
import { agents, messages, threads } from '../database/collections.js';
import { ActorType } from '../enums/actor-type.enum.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';
import { lastSeq } from '../messages/last-seq.js';
import { actorId } from '../utils/actor.util.js';
import { newId } from '../utils/id.util.js';
import { requireText } from '../utils/validation.util.js';
import { withThreadLock } from './thread-lock.js';

export interface NewThread {
  title: string;
  /** Becomes the first version of the brief. */
  goal: string;
  members: string[];
}

export async function openThread(
  db: Db,
  actor: Actor,
  { title, goal, members }: NewThread,
): Promise<{ threadId: string }> {
  requireText('title', title, MAX_TITLE_LENGTH);
  requireText('goal', goal, MAX_BRIEF_LENGTH);

  const own = actor.type === ActorType.Agent ? [actor.id] : [];
  const memberIds = [...new Set([...own, ...members])];
  await requireActiveAgents(db, memberIds);
  if (memberIds.length === own.length) {
    throw new RelayError(ErrorCode.Invalid, 'Name at least one other agent as a member');
  }

  const threadId = newId('thr');
  const now = new Date();
  // The brief goes first, so a thread is never visible without one.
  await saveFirstBrief(db, { threadId, text: goal, authorId: actorId(actor) });
  await threads(db).insertOne({
    _id: threadId,
    title,
    memberIds,
    status: ThreadStatus.Open,
    turnLimit: TURN_LIMIT,
    turnsFromSeq: 0,
    settledSeq: 0,
    createdAt: now,
    updatedAt: now,
  });
  return { threadId };
}

/** Threads the actor can see, most recent first. */
export async function listInbox(db: Db, actor: Actor): Promise<ThreadSummary[]> {
  const filter = actor.type === ActorType.Agent ? { memberIds: actor.id } : {};
  const found = await threads(db)
    .find(filter)
    .sort({ updatedAt: -1 })
    .limit(INBOX_SIZE)
    .toArray();
  return Promise.all(found.map((thread) => summarise(db, actorId(actor), thread)));
}

/** The owner reopens a paused or finished thread and gives it a new set of rounds. */
export async function continueThread(db: Db, threadId: string): Promise<void> {
  const exists = await threads(db).countDocuments({ _id: threadId }, { limit: 1 });
  if (!exists) throw new RelayError(ErrorCode.NotFound, 'There is no thread with this ID');

  await withThreadLock(db, threadId, async () => {
    const seq = await lastSeq(db, threadId);
    await threads(db).updateOne(
      { _id: threadId },
      {
        $set: {
          status: ThreadStatus.Open,
          turnsFromSeq: seq,
          settledSeq: seq,
          updatedAt: new Date(),
        },
      },
    );
  });
}

async function requireActiveAgents(db: Db, names: string[]): Promise<void> {
  const active = await agents(db)
    .find({ revokedAt: { $exists: false } }, { projection: { _id: 1 } })
    .toArray();
  const known = active.map((agent) => agent._id);
  const unknown = names.filter((name) => !known.includes(name));
  if (unknown.length > 0) {
    throw new RelayError(
      ErrorCode.Invalid,
      `Unknown agent: ${unknown.join(', ')}. Known agents: ${known.join(', ')}`,
    );
  }
}

async function summarise(db: Db, readerId: string, thread: ThreadRecord): Promise<ThreadSummary> {
  const cursor = await findCursor(db, thread._id, readerId);
  const [unread, unacked] = await Promise.all([
    messages(db).countDocuments({
      threadId: thread._id,
      seq: { $gt: cursor.readSeq },
      senderId: { $ne: readerId },
    }),
    messages(db).countDocuments({ threadId: thread._id, seq: { $gt: cursor.ackSeq }, to: readerId }),
  ]);
  return { threadId: thread._id, title: thread.title, status: thread.status, unread, unacked };
}
