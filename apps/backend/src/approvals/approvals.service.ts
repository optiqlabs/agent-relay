import { ActivityEvent, ApprovalStatus, ErrorCode, ThreadStatus } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { recordActivity } from '../activity/activity.service.js';
import { MAX_NOTE_LENGTH } from '../constants/limits.js';
import { messages, threads } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import type { Decision } from '../interfaces/decision.interface.js';
import type { NewMessage } from '../interfaces/new-message.interface.js';

/**
 * Records the owner's answer to an agent's request and returns the message that tells the agent.
 * Repeating the same answer is safe, so a decision whose message was lost can be sent again.
 */
export async function decide(
  db: Db,
  { threadId, seq, approved, note = '' }: Decision,
): Promise<NewMessage> {
  if (note.length > MAX_NOTE_LENGTH) {
    throw new RelayError(ErrorCode.Invalid, `note is longer than ${MAX_NOTE_LENGTH} characters`);
  }
  const thread = await threads(db).findOne({ _id: threadId });
  const request = await messages(db).findOne({ threadId, seq, approval: { $exists: true } });
  if (!thread || !request) {
    throw new RelayError(ErrorCode.NotFound, 'There is no such request');
  }
  if (thread.status === ThreadStatus.Done) {
    throw new RelayError(ErrorCode.Invalid, 'This thread is finished. Reopen it to decide.');
  }

  const status = approved ? ApprovalStatus.Approved : ApprovalStatus.Declined;
  const decided = await messages(db).updateOne(
    { _id: request._id, approval: ApprovalStatus.Pending },
    { $set: { approval: status } },
  );
  if (decided.modifiedCount === 1) {
    const event = approved ? ActivityEvent.RequestApproved : ActivityEvent.RequestDeclined;
    await recordActivity(db, event, threadId);
  } else {
    const current = await messages(db).findOne({ _id: request._id });
    if (current?.approval !== status) {
      throw new RelayError(ErrorCode.Invalid, `This request was already ${current?.approval}`);
    }
  }

  const answer = `${approved ? 'Approved' : 'Declined'}: your request in message ${seq}.`;
  return {
    threadId,
    to: [request.senderId],
    body: note.trim() ? `${answer}\n\n${note.trim()}` : answer,
    action: true,
    idempotencyKey: `decision-${seq}`,
  };
}
