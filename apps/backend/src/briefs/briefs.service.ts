import { ErrorCode, type Brief, type BriefVersion } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { hasLiveClaim } from '../claims/claims.service.js';
import { BRIEF_HISTORY_SIZE, MAX_BRIEF_LENGTH } from '../constants/limits.js';
import { OWNER_ID } from '../constants/owner.js';
import { briefs, threads } from '../database/collections.js';
import { ActorType } from '../enums/actor-type.enum.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { BriefUpdate } from '../interfaces/brief-update.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';
import { requireThread } from '../threads/thread-access.js';
import { actorId } from '../utils/actor.util.js';
import { newId } from '../utils/id.util.js';
import { isDuplicateKeyError } from '../utils/mongo-error.util.js';
import { requireText } from '../utils/validation.util.js';

export async function saveFirstBrief(
  db: Db,
  { threadId, text, authorId }: { threadId: string; text: string; authorId: string },
): Promise<void> {
  await insertBrief(db, { threadId, version: 1, text, authorId });
}

export async function latestBrief(db: Db, threadId: string): Promise<Brief> {
  const record = await briefs(db).findOne({ threadId }, { sort: { version: -1 } });
  if (!record) throw new Error(`Thread ${threadId} has no brief`);
  return {
    version: record.version,
    text: record.text,
    fromAgent: record.authorId !== OWNER_ID,
  };
}

/** Every version of the brief, newest first. */
export async function briefHistory(db: Db, threadId: string): Promise<BriefVersion[]> {
  const found = await briefs(db)
    .find({ threadId })
    .sort({ version: -1 })
    .limit(BRIEF_HISTORY_SIZE)
    .toArray();
  return found.map(({ version, text, authorId, createdAt }) => ({
    version,
    text,
    author: authorId,
    createdAt,
  }));
}

/** Saves a new version. Older versions are kept, and a version nobody read is never replaced. */
export async function updateBrief(
  db: Db,
  actor: Actor,
  { threadId, expectedVersion, text }: BriefUpdate,
): Promise<{ version: number }> {
  requireText('text', text, MAX_BRIEF_LENGTH);
  requireTurn(actor, await requireThread(db, actor, threadId));

  const current = await latestBrief(db, threadId);
  if (current.version !== expectedVersion) throw staleBrief(current.version);

  const version = expectedVersion + 1;
  try {
    await insertBrief(db, { threadId, version, text, authorId: actorId(actor) });
  } catch (error) {
    // Someone saved the same version between the check and the insert.
    if (isDuplicateKeyError(error)) throw staleBrief(version);
    throw error;
  }
  await threads(db).updateOne({ _id: threadId }, { $set: { updatedAt: new Date() } });
  return { version };
}

function requireTurn(actor: Actor, thread: ThreadRecord): void {
  if (actor.type === ActorType.Owner) return;
  if (!hasLiveClaim(thread, actor.id, new Date())) {
    throw new RelayError(ErrorCode.Forbidden, 'Claim the thread before you update its brief');
  }
}

function staleBrief(version: number): RelayError {
  return new RelayError(ErrorCode.Stale, `The brief is now at version ${version}. Read it again.`);
}

async function insertBrief(
  db: Db,
  brief: { threadId: string; version: number; text: string; authorId: string },
): Promise<void> {
  await briefs(db).insertOne({ _id: newId('brf'), ...brief, createdAt: new Date() });
}
