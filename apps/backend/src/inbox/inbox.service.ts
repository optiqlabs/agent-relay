import {
  ApprovalStatus,
  DeliveryStatus,
  InboxFilter,
  type InboxPage,
  type InboxThread,
} from '@agentrelay/shared';
import type { Db, Filter } from 'mongodb';
import { INBOX_SIZE } from '../constants/limits.js';
import { OWNER_ID } from '../constants/owner.js';
import { cursors, deliveries, messages, threads } from '../database/collections.js';
import type { InboxRequest } from '../interfaces/inbox-request.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';
import { summariseThread } from '../threads/threads.service.js';
import { snippetAround } from '../utils/snippet.util.js';

/** The owner's list of threads, most recently changed first. */
export async function listOwnerInbox(db: Db, request: InboxRequest): Promise<InboxPage> {
  const { filter = InboxFilter.All, agentId, before } = request;
  const conditions: Filter<ThreadRecord>[] = [await filterCondition(db, filter)];
  if (agentId) conditions.push({ memberIds: agentId });
  if (before) conditions.push({ updatedAt: { $lt: before } });

  const found = await threads(db)
    .find({ $and: conditions })
    .sort({ updatedAt: -1 })
    .limit(INBOX_SIZE + 1)
    .toArray();
  const page = found.slice(0, INBOX_SIZE);
  return {
    threads: await Promise.all(page.map((thread) => describe(db, thread))),
    hasMore: found.length > INBOX_SIZE,
  };
}

async function filterCondition(db: Db, filter: InboxFilter): Promise<Filter<ThreadRecord>> {
  switch (filter) {
    case InboxFilter.All:
      return {};
    case InboxFilter.Unread:
      return unreadCondition(db);
    case InboxFilter.Waiting:
      return withDelivery(db, DeliveryStatus.Outstanding);
    case InboxFilter.Flagged:
      return withDelivery(db, DeliveryStatus.Flagged);
    case InboxFilter.Approval: {
      const pending = { approval: ApprovalStatus.Pending };
      return { _id: { $in: await messages(db).distinct('threadId', pending) } };
    }
  }
}

async function withDelivery(db: Db, status: DeliveryStatus): Promise<Filter<ThreadRecord>> {
  return { _id: { $in: await deliveries(db).distinct('threadId', { status }) } };
}

/** Compares the last message of each thread with how far the owner has read. */
async function unreadCondition(db: Db): Promise<Filter<ThreadRecord>> {
  const read = await cursors(db)
    .aggregate<{ _id: string }>([
      { $match: { readerId: OWNER_ID } },
      { $lookup: { from: 'threads', localField: 'threadId', foreignField: '_id', as: 'thread' } },
      { $match: { $expr: { $gte: ['$readSeq', { $first: '$thread.settledSeq' }] } } },
      { $project: { _id: '$threadId' } },
    ])
    .toArray();
  return { settledSeq: { $gt: 0 }, _id: { $nin: read.map(({ _id }) => _id) } };
}

async function describe(db: Db, thread: ThreadRecord): Promise<InboxThread> {
  const threadId = thread._id;
  const [summary, last, approvals, waitingFor, silent] = await Promise.all([
    summariseThread(db, OWNER_ID, thread),
    messages(db).findOne({ threadId }, { sort: { seq: -1 } }),
    messages(db).countDocuments({ threadId, approval: ApprovalStatus.Pending }),
    deliveries(db).distinct('agentId', { threadId, status: DeliveryStatus.Outstanding }),
    deliveries(db).distinct('agentId', { threadId, status: DeliveryStatus.Flagged }),
  ]);
  return {
    ...summary,
    members: thread.memberIds,
    updatedAt: thread.updatedAt,
    ...(last && { lastMessage: { from: last.senderId, snippet: snippetAround(last.body, '') } }),
    approvals,
    waitingFor,
    silent,
  };
}
