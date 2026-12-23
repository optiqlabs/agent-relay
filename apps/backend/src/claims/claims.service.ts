import { ErrorCode, ThreadStatus } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { DEFAULT_CLAIM_MINUTES, MAX_CLAIM_MINUTES } from '../constants/limits.js';
import { threads } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor, AgentActor } from '../interfaces/actor.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';
import { requireThread } from '../threads/thread-access.js';
import { actorId } from '../utils/actor.util.js';

export interface ClaimRequest {
  threadId: string;
  minutes?: number | undefined;
}

/**
 * Takes the thread for one run of one agent. A live claim refuses everyone, including another
 * run of the same agent, because both runs sign in with the same key.
 */
export async function claimThread(
  db: Db,
  actor: AgentActor,
  { threadId, minutes = DEFAULT_CLAIM_MINUTES }: ClaimRequest,
): Promise<{ until: Date }> {
  const thread = await requireThread(db, actor, threadId);
  if (thread.status !== ThreadStatus.Open) {
    throw new RelayError(ErrorCode.Invalid, `This thread is ${thread.status}`);
  }
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > MAX_CLAIM_MINUTES) {
    throw new RelayError(ErrorCode.Invalid, `minutes must be between 1 and ${MAX_CLAIM_MINUTES}`);
  }

  const now = new Date();
  const until = new Date(now.getTime() + minutes * 60_000);
  const result = await threads(db).updateOne(
    {
      _id: threadId,
      status: ThreadStatus.Open,
      $or: [{ claim: { $exists: false } }, { 'claim.until': { $lte: now } }],
    },
    { $set: { claim: { agentId: actor.id, until } } },
  );
  if (result.modifiedCount === 0) {
    throw new RelayError(ErrorCode.Claimed, 'Another run is working on this thread. Stop here.');
  }
  return { until };
}

export function hasLiveClaim({ claim }: ThreadRecord, now: Date): boolean {
  return claim !== undefined && claim.until > now;
}

export async function releaseClaim(db: Db, actor: Actor, threadId: string): Promise<void> {
  await threads(db).updateOne(
    { _id: threadId, 'claim.agentId': actorId(actor) },
    { $unset: { claim: '' } },
  );
}
