import {
  ActivityEvent,
  DeliveryStatus,
  ErrorCode,
  ThreadStatus,
  type ThreadSummary,
} from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { recordActivity } from '../activity/activity.service.js';
import { requireReachable } from '../agents/agent-directory.service.js';
import { saveFirstBrief } from '../briefs/briefs.service.js';
import {
  DEFAULT_ROUNDS,
  DEFAULT_TOKEN_LIMIT,
  DEFAULT_TURN_LIMIT,
  INBOX_SIZE,
  MAX_BRIEF_LENGTH,
  MAX_NEW_THREADS_PER_DAY,
  MAX_TITLE_LENGTH,
} from '../constants/limits.js';
import { findCursor } from '../cursors/cursors.service.js';
import { briefs, deliveries, messages, threads } from '../database/collections.js';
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
  if (actor.type === ActorType.Agent) await requireThreadAllowance(db, actor.id);

  const own = actor.type === ActorType.Agent ? [actor.id] : [];
  const memberIds = [...new Set([...own, ...members])];
  await requireReachable(
    db,
    actor,
    memberIds.filter((id) => !own.includes(id)),
  );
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
    limits: {
      turns: Math.max(DEFAULT_TURN_LIMIT, memberIds.length * DEFAULT_ROUNDS),
      tokens: DEFAULT_TOKEN_LIMIT,
    },
    turnsFromSeq: 0,
    tokensServed: 0,
    tokensFrom: 0,
    settledSeq: 0,
    createdAt: now,
    updatedAt: now,
  });
  return { threadId };
}

async function requireThreadAllowance(db: Db, agentId: string): Promise<void> {
  const yesterday = new Date(Date.now() - 24 * 60 * 60_000);
  const opened = await briefs(db).countDocuments({
    authorId: agentId,
    version: 1,
    createdAt: { $gt: yesterday },
  });
  if (opened >= MAX_NEW_THREADS_PER_DAY) {
    throw new RelayError(
      ErrorCode.Invalid,
      `You opened ${opened} threads in 24 hours, which is the limit. Use an existing thread`,
    );
  }
}

/** Threads the actor can see, most recent first. An agent also learns where it is its turn. */
export async function listInbox(db: Db, actor: Actor): Promise<ThreadSummary[]> {
  const filter = actor.type === ActorType.Agent ? { memberIds: actor.id } : {};
  const found = await threads(db).find(filter).sort({ updatedAt: -1 }).limit(INBOX_SIZE).toArray();
  const summaries = await Promise.all(
    found.map((thread) => summariseThread(db, actorId(actor), thread)),
  );
  if (actor.type === ActorType.Owner) return summaries;

  const waiting = await deliveries(db).distinct('threadId', {
    agentId: actor.id,
    status: { $in: [DeliveryStatus.Outstanding, DeliveryStatus.Flagged] },
  });
  return summaries.map((summary) => ({
    ...summary,
    ...(summary.status === ThreadStatus.Open &&
      waiting.includes(summary.threadId) && { yourTurn: true as const }),
  }));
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
    messages(db).countDocuments({
      threadId: thread._id,
      seq: { $gt: cursor.ackSeq },
      to: readerId,
    }),
  ]);
  return { threadId: thread._id, title: thread.title, status: thread.status, unread, unacked };
}
