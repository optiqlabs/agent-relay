import { ErrorCode, ThreadStatus, type ThreadClaim } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { DEFAULT_CLAIM_MINUTES, MAX_CLAIM_MINUTES } from '../constants/limits.js';
import { threads } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor, AgentActor } from '../interfaces/actor.interface.js';
import type { ClaimRequest } from '../interfaces/claim-request.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';
import { requireThread } from '../threads/thread-access.js';
import { actorId } from '../utils/actor.util.js';

/**
 * Takes the thread for one run of an agent, and refuses its other runs, which sign in with the
 * same key. Other agents have claims of their own, so agents asked together work together.
 */
export async function claimThread(
  db: Db,
  actor: AgentActor,
  { threadId, agentId = actor.id, minutes = DEFAULT_CLAIM_MINUTES }: ClaimRequest,
): Promise<{ until: Date }> {
  if (agentId !== actor.id) {
    throw new RelayError(
      ErrorCode.Forbidden,
      `This connector belongs to ${actor.id}. Use the connector of ${agentId}.`,
    );
  }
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
      $or: [{ [claimOf(actor.id)]: { $exists: false } }, { [claimOf(actor.id)]: { $lte: now } }],
    },
    { $set: { [claimOf(actor.id)]: until } },
  );
  if (result.modifiedCount === 0) {
    throw new RelayError(
      ErrorCode.Claimed,
      'Another run of yours is working on this thread. Stop here.',
    );
  }
  return { until };
}

export function hasLiveClaim({ claims }: ThreadRecord, agentId: string, now: Date): boolean {
  const until = claims?.[agentId];
  return until !== undefined && until > now;
}

export function listLiveClaims({ claims = {} }: ThreadRecord, now: Date): ThreadClaim[] {
  return Object.entries(claims)
    .filter(([, until]) => until > now)
    .map(([agentId, until]) => ({ agentId, until }));
}

/** The field with an agent's claim. An agent ID has no dots, so it is safe in a path. */
export function claimOf(agentId: string): `claims.${string}` {
  return `claims.${agentId}`;
}

export async function releaseClaim(db: Db, actor: Actor, threadId: string): Promise<void> {
  await threads(db).updateOne({ _id: threadId }, { $unset: { [claimOf(actorId(actor))]: '' } });
}
