import { DeliveryStatus, isScheduled, ThreadStatus } from '@agentrelay/shared';
import type { Db, Filter } from 'mongodb';
import { saveWakeResult } from '../agents/agent-wake.service.js';
import { hasLiveClaim } from '../claims/claims.service.js';
import { SWEEP_WINDOW_MS } from '../constants/wake.js';
import { findCursor } from '../cursors/cursors.service.js';
import { agents, deliveries, threads } from '../database/collections.js';
import type { DeliveryRecord } from '../interfaces/delivery-record.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';
import type { WakeDependencies } from '../interfaces/wake-dependencies.interface.js';
import { newId } from '../utils/id.util.js';
import { isDuplicateKeyError } from '../utils/mongo-error.util.js';
import { findHold, findPending, isBusy } from './wake-rules.js';
import { sendWake } from './wake-sender.js';
import { WAKEABLE } from './wakeable.js';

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

/** Starts the work that waited while the agent was busy, oldest first. */
export async function wakeForNextJob(
  deps: WakeDependencies,
  agentId: string,
  now = new Date(),
): Promise<void> {
  const open = await threads(deps.db)
    .find({
      memberIds: agentId,
      status: ThreadStatus.Open,
      updatedAt: { $gt: new Date(now.getTime() - SWEEP_WINDOW_MS) },
    })
    .sort({ updatedAt: 1 })
    .toArray();
  for (const thread of open) await wakeMember(deps, thread, agentId, now);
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
  const agent = await agents(db).findOne({ _id: delivery.agentId, ...WAKEABLE });
  if (!agent || (!agent.wake && !isScheduled(agent.kind))) return;

  const taken = await deliveries(db).updateOne(
    { _id: delivery._id, status: DeliveryStatus.Outstanding, attempts: delivery.attempts },
    { $inc: { attempts: 1 }, $set: { lastAttemptAt: now } },
  );
  if (taken.modifiedCount === 0) return;

  if (!agent.wake) {
    const lastResult = 'Waits for its next scheduled check';
    await deliveries(db).updateOne({ _id: delivery._id }, { $set: { lastResult } });
    return;
  }
  const result = await sendWake(deps, agent.kind, agent.wake, {
    event_id: delivery._id,
    agent: agent._id,
    thread_id: delivery.threadId,
    seq: delivery.seq,
  });
  await deliveries(db).updateOne({ _id: delivery._id }, { $set: { lastResult: result.text } });
  await saveWakeResult(db, agent._id, result);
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
  if (thread.status !== ThreadStatus.Open || hasLiveClaim(thread, agentId, now)) return;

  const agent = await agents(db).findOne({ _id: agentId, ...WAKEABLE });
  if (!agent) return;

  const pending = await findPending(db, thread._id, agentId, ackSeq);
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
  if (await findHold(db, thread, agent, now)) return;

  // Only flagged ones: a parallel call may have just created an outstanding delivery.
  await deliveries(db).updateMany(
    { ...member, status: DeliveryStatus.Flagged },
    { $set: { status: DeliveryStatus.Closed } },
  );
  const delivery = await insertDelivery(db, { ...member, seq: pending.seq }, now);
  if (!delivery) return;
  if (await isBusy(db, agent, thread._id, now)) {
    // Another thread took the last place at the same moment. The next sweep decides again.
    await deliveries(db).deleteOne({ _id: delivery._id });
    return;
  }
  await attemptDelivery(deps, delivery, now);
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
