import { DeliveryStatus, isScheduled, ThreadStatus } from '@agentrelay/shared';
import { hasLiveClaim } from '../claims/claims.service.js';
import {
  ACK_DEADLINE_MS,
  MAX_WAKE_ATTEMPTS,
  SCHEDULED_DEADLINE_MS,
  SWEEP_INTERVAL_MS,
  SWEEP_WINDOW_MS,
} from '../constants/wake.js';
import { agents, deliveries, threads } from '../database/collections.js';
import type { DeliveryRecord } from '../interfaces/delivery-record.interface.js';
import type { WakeDependencies } from '../interfaces/wake-dependencies.interface.js';
import { attemptDelivery, closeDeliveries, wakeThread } from './wake.service.js';

/** Sends wakes that a restart or an expired claim left behind, then follows up on silent agents. */
export async function sweep(deps: WakeDependencies, now = new Date()): Promise<void> {
  const { db } = deps;
  // Oldest first, so that a busy agent takes its waiting threads in turn.
  const recent = await threads(db)
    .find({
      status: ThreadStatus.Open,
      updatedAt: { $gt: new Date(now.getTime() - SWEEP_WINDOW_MS) },
    })
    .sort({ updatedAt: 1 })
    .project<{ _id: string }>({ _id: 1 })
    .toArray();
  await each(recent, ({ _id }) => wakeThread(deps, _id, now));

  const overdue = await deliveries(db)
    .find({
      status: DeliveryStatus.Outstanding,
      lastAttemptAt: { $lte: new Date(now.getTime() - ACK_DEADLINE_MS) },
    })
    .toArray();
  await each(overdue, (delivery) => followUp(deps, delivery, now));
}

/** Sweeps every minute until the returned function is called. */
export function startSweeper(deps: WakeDependencies): () => void {
  let running = false;
  const timer = setInterval(() => {
    if (running) return;
    running = true;
    sweep(deps)
      .catch((error: unknown) => {
        console.error('The sweep failed', error);
      })
      .finally(() => {
        running = false;
      });
  }, SWEEP_INTERVAL_MS);
  return () => {
    clearInterval(timer);
  };
}

async function followUp(
  deps: WakeDependencies,
  delivery: DeliveryRecord,
  now: Date,
): Promise<void> {
  const { db } = deps;
  const thread = await threads(db).findOne({ _id: delivery.threadId });
  if (thread?.status !== ThreadStatus.Open) {
    await closeDeliveries(db, { _id: delivery._id });
    return;
  }
  if (hasLiveClaim(thread, delivery.agentId, now)) return;

  const agent = await agents(db).findOne({ _id: delivery.agentId });
  const waited = now.getTime() - delivery.createdAt.getTime();
  if (agent && isScheduled(agent.kind) && waited < SCHEDULED_DEADLINE_MS) return;

  if (delivery.attempts < MAX_WAKE_ATTEMPTS) {
    await attemptDelivery(deps, delivery, now);
    return;
  }
  await deliveries(db).updateOne(
    { _id: delivery._id, status: DeliveryStatus.Outstanding, attempts: delivery.attempts },
    { $set: { status: DeliveryStatus.Flagged } },
  );
  console.warn(`${delivery.agentId} did not answer in thread ${delivery.threadId}`);
}

/** Goes through every item even when one fails, so one bad thread cannot block the others. */
async function each<T>(items: T[], run: (item: T) => Promise<void>): Promise<void> {
  for (const item of items) {
    try {
      await run(item);
    } catch (error) {
      console.error('A wake-up check failed', error);
    }
  }
}
