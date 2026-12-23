import {
  ReceiptStatus,
  type FileInfo,
  type Message,
  type MessagePage,
  type Receipt,
  type ThreadPage,
} from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { requireRead } from '../acks/acks.service.js';
import { latestBrief } from '../briefs/briefs.service.js';
import { READ_BUDGET, READ_PAGE_SIZE } from '../constants/limits.js';
import { advanceCursor, findCursor } from '../cursors/cursors.service.js';
import { messages } from '../database/collections.js';
import { listSentFiles } from '../files/files.service.js';
import { ActorType } from '../enums/actor-type.enum.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { MessageRecord } from '../interfaces/message-record.interface.js';
import type { ReadRequest } from '../interfaces/read-request.interface.js';
import type { RecordPage } from '../interfaces/record-page.interface.js';
import { actorId } from '../utils/actor.util.js';
import { requireThread } from './thread-access.js';
import { countTokens } from './thread-limits.service.js';

/** One page of a thread's messages for the owner. Without `before` it is the newest page. */
export async function readHistory(
  db: Db,
  threadId: string,
  before = Number.MAX_SAFE_INTEGER,
): Promise<MessagePage> {
  const { records, hasMore } = await readOlder(db, threadId, before);
  return { messages: await toMessages(db, threadId, records), hasMore };
}

/** Returns what the reader has not acknowledged yet, so a crashed run loses nothing. */
export async function readThread(db: Db, actor: Actor, request: ReadRequest): Promise<ThreadPage> {
  const { threadId, haveBriefVersion, after, before } = request;
  const readerId = actorId(actor);
  const thread = await requireThread(db, actor, threadId);
  if (after !== undefined) await requireRead(db, actor, threadId, after);

  const [brief, receipts, page] = await Promise.all([
    latestBrief(db, threadId),
    latestReceipts(db, threadId, readerId),
    before === undefined ? readNew(db, threadId, readerId, after) : readOlder(db, threadId, before),
  ]);

  const found = await toMessages(db, threadId, page.records);
  const newBrief = brief.version === haveBriefVersion ? undefined : brief;
  if (actor.type === ActorType.Agent) {
    const texts = found.flatMap(({ body, files = [] }) => [
      body,
      ...files.map(({ name, summary }) => name + summary),
    ]);
    await countTokens(db, threadId, newBrief ? [newBrief.text, ...texts] : texts);
  }

  return {
    title: thread.title,
    status: thread.status,
    ...(newBrief && { brief: newBrief }),
    messages: found,
    hasMore: page.hasMore,
    receipts,
  };
}

async function readNew(db: Db, threadId: string, readerId: string, after = 0): Promise<RecordPage> {
  const { ackSeq } = await findCursor(db, threadId, readerId);
  const start = Math.max(ackSeq, after);
  const found = await messages(db)
    .find({ threadId, seq: { $gt: start }, senderId: { $ne: readerId } })
    .sort({ seq: 1 })
    .limit(READ_PAGE_SIZE + 1)
    .toArray();
  const page = fitBudget(found);
  const last = page.records.at(-1);
  if (last) await advanceCursor(db, threadId, readerId, { readSeq: last.seq });
  return page;
}

async function readOlder(db: Db, threadId: string, before: number): Promise<RecordPage> {
  const found = await messages(db)
    .find({ threadId, seq: { $lt: before } })
    .sort({ seq: -1 })
    .limit(READ_PAGE_SIZE + 1)
    .toArray();
  const page = fitBudget(found);
  return { ...page, records: page.records.reverse() };
}

/** Keeps messages until the text budget is spent, and always at least one. */
function fitBudget(found: MessageRecord[]): RecordPage {
  let used = 0;
  const overflow = found.findIndex((record, index) => {
    used += record.body.length;
    return index >= READ_PAGE_SIZE || (index > 0 && used > READ_BUDGET);
  });
  if (overflow === -1) return { records: found, hasMore: false };
  return { records: found.slice(0, overflow), hasMore: true };
}

async function latestReceipts(db: Db, threadId: string, senderId: string): Promise<Receipt[]> {
  const latest = await messages(db).findOne({ threadId, senderId }, { sort: { seq: -1 } });
  if (!latest) return [];
  return Promise.all(
    latest.to.map(async (recipient) => {
      const { readSeq, ackSeq } = await findCursor(db, threadId, recipient);
      let status = ReceiptStatus.Sent;
      if (readSeq >= latest.seq) status = ReceiptStatus.Read;
      if (ackSeq >= latest.seq) status = ReceiptStatus.Acked;
      return { seq: latest.seq, recipient, status };
    }),
  );
}

async function toMessages(db: Db, threadId: string, records: MessageRecord[]): Promise<Message[]> {
  const files = await listSentFiles(
    db,
    threadId,
    records.map(({ seq }) => seq),
  );
  return records.map((record) => toMessage(record, files.get(record.seq)));
}

function toMessage(record: MessageRecord, files?: FileInfo[]): Message {
  return {
    seq: record.seq,
    from: record.senderId,
    fromAgent: record.senderType === ActorType.Agent,
    to: record.to,
    body: record.body,
    ...(record.redacted && { redacted: true }),
    action: record.action,
    ...(record.approval && { approval: record.approval }),
    ...(files && { files }),
    createdAt: record.createdAt,
  };
}
