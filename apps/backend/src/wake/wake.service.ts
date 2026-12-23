import { ThreadStatus } from '@agentrelay/shared';
import type { Db, Filter } from 'mongodb';
import { hasLiveClaim } from '../claims/claims.service.js';
import { findCursor } from '../cursors/cursors.service.js';
import { agents, deliveries, messages, threads } from '../database/collections.js';
import { DeliveryStatus } from '../enums/delivery-status.enum.js';
import type { DeliveryRecord } from '../interfaces/delivery-record.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';
import type { WakeDependencies } from '../interfaces/wake-dependencies.interface.js';
import { newId } from '../utils/id.util.js';
import { isDuplicateKeyError } from '../utils/mongo-error.util.js';
import { sendWake } from './wake-sender.js';

const ACTIVE = { $in: [DeliveryStatus.Outstanding, DeliveryStatus.Flagged] };

/**
 * Wakes each member that has unhandled work in this thread and was not woken for it yet.
 * It works from the stored state only, so it is safe to call at any time.
 */
export async function wakeThread(
  deps: WakeDependencies,
  threadId: string,
  now = new Date(),
): Promise<void> {
  const thread = await threads(deps.db).findOne({ _id: threadId });
  if (!thread) return;
  await Promise.all(thread.memberIds.map((agentId) => wakeMember(deps, thread, agentId, now)));
}

export async function closeDeliveries(db: Db, filter: Filter<DeliveryRecord>): Promise<void> {
  await deliveries(db).updateMany(
    { ...filter, status: ACTIVE },
    { $set: { status: DeliveryStatus.Closed } },
  );
}

/** Sends a delivery, unless another process has just taken this attempt. */
export async function attemptDelivery(
  deps: WakeDependencies,
  delivery: DeliveryRecord,
  now: Date,
): Promise<void> {
  const { db } = deps;
  const agent = await agents(db).findOne({ _id: delivery.agentId });
  if (!agent?.wake) return;

  const taken = await deliveries(db).updateOne(
    { _id: delivery._id, status: DeliveryStatus.Outstanding, attempts: delivery.attempts },
    { $inc: { attempts: 1 }, $set: { lastAttemptAt: now } },
  );
  if (taken.modifiedCount === 0) return;

  const lastResult = await sendWake(deps, agent.kind, agent.wake, {
    event_id: delivery._id,
    thread_id: delivery.threadId,
    seq: delivery.seq,
  });
  await deliveries(db).updateOne({ _id: delivery._id }, { $set: { lastResult } });
}

async function wakeMember(
  deps: WakeDependencies,
  thread: ThreadRecord,
  agentId: string,
  now: Date,
): Promise<void> {
  const { db } = deps;
  const member = { threadId: thread._id, agentId };
  const { ackSeq } = await findCursor(db, thread._id, agentId);
  await closeDeliveries(db, { ...member, seq: { $lte: ackSeq } });

  // A live claim ends with an acknowledgment or expires, and both lead back here.
  if (thread.status !== ThreadStatus.Open || hasLiveClaim(thread, now)) return;

  const canWake = await agents(db).countDocuments({ _id: agentId, wake: { $exists: true } });
  if (!canWake) return;

  const pending = await messages(db).findOne(
    { threadId: thread._id, to: agentId, action: true, seq: { $gt: ackSeq } },
    { sort: { seq: -1 }, projection: { seq: 1 } },
  );
  if (!pending) return;

  const outstanding = await deliveries(db).countDocuments({
    ...member,
    status: DeliveryStatus.Outstanding,
  });
  const flagged = await deliveries(db).countDocuments({
    ...member,
    status: DeliveryStatus.Flagged,
    seq: { $gte: pending.seq },
  });
  if (outstanding || flagged) return;

  // Only flagged ones: a parallel call may have just created an outstanding delivery.
  await deliveries(db).updateMany(
    { ...member, status: DeliveryStatus.Flagged },
    { $set: { status: DeliveryStatus.Closed } },
  );
  const delivery = await insertDelivery(db, { ...member, seq: pending.seq }, now);
  if (delivery) await attemptDelivery(deps, delivery, now);
}

/** Returns null when another call has already created the outstanding delivery. */
async function insertDelivery(
  db: Db,
  target: Pick<DeliveryRecord, 'threadId' | 'agentId' | 'seq'>,
  now: Date,
): Promise<DeliveryRecord | null> {
  const delivery: DeliveryRecord = {
    _id: newId('evt'),
    ...target,
    status: DeliveryStatus.Outstanding,
    attempts: 0,
    lastAttemptAt: now,
    createdAt: now,
  };
  try {
    await deliveries(db).insertOne(delivery);
    return delivery;
  } catch (error) {
    if (isDuplicateKeyError(error)) return null;
    throw error;
  }
}
