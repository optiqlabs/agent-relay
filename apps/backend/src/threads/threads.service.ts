import { ActivityEvent, ErrorCode, ThreadStatus, type ThreadSummary } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { recordActivity } from '../activity/activity.service.js';
import { saveFirstBrief } from '../briefs/briefs.service.js';
import { DEFAULT_TOKEN_LIMIT, DEFAULT_TURN_LIMIT, INBOX_SIZE, MAX_BRIEF_LENGTH, MAX_TITLE_LENGTH } from '../constants/limits.js';
import { findCursor } from '../cursors/cursors.service.js';
import { agents, messages, threads } from '../database/collections.js';
import { ActorType } from '../enums/actor-type.enum.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { NewThread } from '../interfaces/new-thread.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';
import { lastSeq } from '../messages/last-seq.js';
import { actorId } from '../utils/actor.util.js';
import { newId } from '../utils/id.util.js';
import { requireText } from '../utils/validation.util.js';
import { withThreadLock } from './thread-lock.js';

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
    limits: { turns: DEFAULT_TURN_LIMIT, tokens: DEFAULT_TOKEN_LIMIT },
    turnsFromSeq: 0,
    tokensServed: 0,
    tokensFrom: 0,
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
  return Promise.all(found.map((thread) => summariseThread(db, actorId(actor), thread)));
}

/** The owner reopens a paused or finished thread and gives it a new set of rounds and tokens. */
export async function continueThread(db: Db, threadId: string): Promise<void> {
  await withExistingThread(db, threadId, async ({ tokensServed }) => {
    const seq = await lastSeq(db, threadId);
    await threads(db).updateOne(
      { _id: threadId },
      {
        $set: {
          status: ThreadStatus.Open,
          turnsFromSeq: seq,
          tokensFrom: tokensServed,
          settledSeq: seq,
          updatedAt: new Date(),
        },
      },
    );
  });
  await recordActivity(db, ActivityEvent.ThreadContinued, threadId);
}

/** Stops wake-ups. An agent that is already working can still post its result. */
export async function pauseThread(db: Db, threadId: string): Promise<void> {
  await withExistingThread(db, threadId, async ({ status }) => {
    if (status !== ThreadStatus.Open) {
      throw new RelayError(ErrorCode.Invalid, `This thread is already ${status}`);
    }
    await threads(db).updateOne(
      { _id: threadId },
      { $set: { status: ThreadStatus.Paused, updatedAt: new Date() } },
    );
  });
  await recordActivity(db, ActivityEvent.ThreadPaused, threadId);
}

/** Runs one change on a thread while nobody else can post to it. */
async function withExistingThread(
  db: Db,
  threadId: string,
  change: (thread: ThreadRecord) => Promise<void>,
): Promise<void> {
  const notFound = new RelayError(ErrorCode.NotFound, 'There is no thread with this ID');
  if (!(await threads(db).countDocuments({ _id: threadId }, { limit: 1 }))) throw notFound;
  await withThreadLock(db, threadId, async () => {
    const thread = await threads(db).findOne({ _id: threadId });
    if (!thread) throw notFound;
    await change(thread);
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

export async function summariseThread(
  db: Db,
  readerId: string,
  thread: ThreadRecord,
): Promise<ThreadSummary> {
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
