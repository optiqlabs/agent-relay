import { ApprovalStatus, ErrorCode, ThreadStatus } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { applyAck, requireRead } from '../acks/acks.service.js';
import { releaseClaim } from '../claims/claims.service.js';
import { MAX_BODY_LENGTH, MAX_IDEMPOTENCY_KEY_LENGTH } from '../constants/limits.js';
import { OWNER_ID } from '../constants/owner.js';
import { skipOwnMessage } from '../cursors/cursors.service.js';
import { messages, threads } from '../database/collections.js';
import { sendFiles } from '../files/files.service.js';
import { ActorType } from '../enums/actor-type.enum.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { MessageRecord } from '../interfaces/message-record.interface.js';
import type { NewMessage } from '../interfaces/new-message.interface.js';
import type { PostResult } from '../interfaces/post-result.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';
import { requireThread } from '../threads/thread-access.js';
import { isOverLimit } from '../threads/thread-limits.service.js';
import { withThreadLock } from '../threads/thread-lock.js';
import { actorId } from '../utils/actor.util.js';
import { newId } from '../utils/id.util.js';
import { requireText } from '../utils/validation.util.js';
import { lastSeq } from './last-seq.js';

export async function postMessage(db: Db, actor: Actor, message: NewMessage): Promise<PostResult> {
  const { threadId, ackUpTo } = message;
  validate(message);
  await requireThread(db, actor, threadId);

  return withThreadLock(db, threadId, async () => {
    const thread = await requireThread(db, actor, threadId);
    if (ackUpTo !== undefined) await requireRead(db, actor, threadId, ackUpTo);

    const earlier = await messages(db).findOne({
      threadId,
      senderId: actorId(actor),
      idempotencyKey: message.idempotencyKey,
    });
    const stored = earlier ?? (await store(db, actor, thread, message));
    // Also runs for a repeat, which finishes a first attempt that stopped halfway.
    const status = await settle(db, thread, stored);
    await sendFiles(db, stored);
    if (actor.type === ActorType.Owner) await skipOwnMessage(db, threadId, stored.seq);
    if (ackUpTo !== undefined) await applyAck(db, actor, threadId, ackUpTo);
    // Passing the turn also ends the sender's claim, or the next agent would find it taken.
    if (stored.action || stored.done) await releaseClaim(db, actor, threadId);

    return { seq: stored.seq, status, duplicate: earlier !== null };
  });
}

function validate({ body, idempotencyKey, action, done, needsApproval }: NewMessage): void {
  requireText('body', body, MAX_BODY_LENGTH);
  requireText('idempotency key', idempotencyKey, MAX_IDEMPOTENCY_KEY_LENGTH);
  if (action && done) {
    throw new RelayError(
      ErrorCode.Invalid,
      'A message that finishes the thread cannot ask for action',
    );
  }
  if (needsApproval && (action || done)) {
    throw new RelayError(
      ErrorCode.Invalid,
      'A request for approval goes to the owner alone, without action or done',
    );
  }
}

async function store(
  db: Db,
  actor: Actor,
  thread: ThreadRecord,
  message: NewMessage,
): Promise<MessageRecord> {
  if (thread.status === ThreadStatus.Done) {
    throw new RelayError(ErrorCode.Invalid, 'This thread is finished');
  }

  const record: MessageRecord = {
    _id: newId('msg'),
    threadId: thread._id,
    seq: (await lastSeq(db, thread._id)) + 1,
    senderType: actor.type,
    senderId: actorId(actor),
    to: message.needsApproval ? [OWNER_ID] : recipients(actor, thread, message),
    body: message.body,
    action: message.action,
    done: message.done ?? false,
    ...(message.needsApproval && { approval: ApprovalStatus.Pending }),
    idempotencyKey: message.idempotencyKey,
    createdAt: new Date(),
  };
  await messages(db).insertOne(record);
  return record;
}

function recipients(
  actor: Actor,
  { memberIds }: ThreadRecord,
  { to, action }: NewMessage,
): string[] {
  const senderId = actorId(actor);
  if (!to || to.length === 0) {
    const others = memberIds.filter((memberId) => memberId !== senderId);
    if (action && actor.type === ActorType.Agent && others.length > 1) {
      // Otherwise every answer would wake the whole thread.
      throw new RelayError(
        ErrorCode.Invalid,
        `Name in "to" who must act. Choose from: ${others.join(', ')}`,
      );
    }
    return others;
  }

  const allowed = [...memberIds, OWNER_ID].filter((id) => id !== senderId);
  const unknown = to.filter((id) => !allowed.includes(id));
  if (unknown.length > 0) {
    throw new RelayError(
      ErrorCode.Invalid,
      `Cannot send to ${unknown.join(', ')}. Choose from: ${allowed.join(', ')}`,
    );
  }
  return [...new Set(to)];
}

/** Applies a message to the thread's status, once. */
async function settle(db: Db, thread: ThreadRecord, message: MessageRecord): Promise<ThreadStatus> {
  if (message.seq <= thread.settledSeq) return thread.status;

  let { status } = thread;
  if (message.done) {
    status = ThreadStatus.Done;
  } else if (message.action && message.senderType === ActorType.Agent) {
    if (await isOverLimit(db, thread)) status = ThreadStatus.Paused;
  }

  await threads(db).updateOne(
    { _id: thread._id },
    { $set: { status, settledSeq: message.seq, updatedAt: new Date() } },
  );
  return status;
}
