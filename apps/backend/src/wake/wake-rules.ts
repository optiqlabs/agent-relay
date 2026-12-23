import { DeliveryStatus, HoldReason, ThreadStatus, type Hold } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { claimOf, hasLiveClaim } from '../claims/claims.service.js';
import { findCursor } from '../cursors/cursors.service.js';
import { agents, cursors, deliveries, messages, threads } from '../database/collections.js';
import { ActorType } from '../enums/actor-type.enum.js';
import type { AgentRecord } from '../interfaces/agent-record.interface.js';
import type { MessageRecord } from '../interfaces/message-record.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';
import { WAKEABLE } from './wakeable.js';

/** The newest message that asks the agent for something it has not acknowledged. */
export async function findPending(
  db: Db,
  threadId: string,
  agentId: string,
  ackSeq: number,
): Promise<Pick<MessageRecord, 'seq'> | null> {
  return messages(db).findOne(
    { threadId, to: agentId, action: true, seq: { $gt: ackSeq } },
    { sort: { seq: -1 }, projection: { seq: 1 } },
  );
}

/** Why an agent with pending work must wait, or undefined when it can be woken. */
export async function findHold(
  db: Db,
  thread: ThreadRecord,
  agent: AgentRecord,
  now: Date,
): Promise<HoldReason | undefined> {
  if (await isWaitingForAnswers(db, thread, agent._id)) return HoldReason.Answers;
  if (await isBusy(db, agent, thread._id, now)) return HoldReason.Busy;
  return undefined;
}

/** Everyone who has work in an open thread and was not woken for it yet. */
export async function listHolds(db: Db, thread: ThreadRecord, now: Date): Promise<Hold[]> {
  if (thread.status !== ThreadStatus.Open) return [];
  const threadId = thread._id;
  const woken = await deliveries(db).distinct('agentId', {
    threadId,
    status: { $in: [DeliveryStatus.Outstanding, DeliveryStatus.Flagged] },
  });
  const waiting = await agents(db)
    .find({ _id: { $in: thread.memberIds, $nin: woken }, ...WAKEABLE })
    .toArray();
  const holds = await Promise.all(
    waiting.map(async (agent) => {
      if (hasLiveClaim(thread, agent._id, now)) return [];
      const { ackSeq } = await findCursor(db, threadId, agent._id);
      if (!(await findPending(db, threadId, agent._id, ackSeq))) return [];
      const reason = await findHold(db, thread, agent, now);
      return reason ? [{ agentId: agent._id, reason }] : [];
    }),
  );
  return holds.flat();
}

/** True when the agent already works on as many other threads as the owner allows. */
export async function isBusy(
  db: Db,
  { _id: agentId, maxJobs }: AgentRecord,
  threadId: string,
  now: Date,
): Promise<boolean> {
  const woken = await deliveries(db).distinct('threadId', {
    agentId,
    status: DeliveryStatus.Outstanding,
  });
  const jobs = await threads(db).countDocuments({
    _id: { $ne: threadId },
    status: ThreadStatus.Open,
    $or: [{ _id: { $in: woken } }, { [claimOf(agentId)]: { $gt: now } }],
  });
  return jobs >= maxJobs;
}

/**
 * True when the agent asked several others and some still work on it. It is then woken once for all
 * the answers. An agent that is silent or cannot be woken is not waited for, and a request from the
 * owner is never held back.
 */
async function isWaitingForAnswers(
  db: Db,
  { _id: threadId, memberIds }: ThreadRecord,
  agentId: string,
): Promise<boolean> {
  const asked = await messages(db).findOne(
    { threadId, senderId: agentId, action: true },
    { sort: { seq: -1 } },
  );
  const others = asked?.to.filter((id) => memberIds.includes(id)) ?? [];
  if (!asked || others.length < 2) return false;

  const fromOwner = await messages(db).countDocuments(
    { threadId, to: agentId, action: true, senderType: ActorType.Owner, seq: { $gt: asked.seq } },
    { limit: 1 },
  );
  if (fromOwner) return false;

  const [answered, silent, wakeable] = await Promise.all([
    cursors(db).distinct('readerId', {
      threadId,
      readerId: { $in: others },
      ackSeq: { $gte: asked.seq },
    }),
    deliveries(db).distinct('agentId', { threadId, status: DeliveryStatus.Flagged }),
    agents(db).distinct('_id', { _id: { $in: others }, ...WAKEABLE }),
  ]);
  return wakeable.some((id) => !answered.includes(id) && !silent.includes(id));
}
