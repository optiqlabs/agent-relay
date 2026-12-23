import { ErrorCode } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { threads } from '../database/collections.js';
import { ActorType } from '../enums/actor-type.enum.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';

/** Loads a thread the actor may see. The owner sees all; an agent sees only its own. */
export async function requireThread(db: Db, actor: Actor, threadId: string): Promise<ThreadRecord> {
  const thread = await threads(db).findOne({ _id: threadId });
  if (!thread) throw new RelayError(ErrorCode.NotFound, 'There is no thread with this ID');
  if (actor.type === ActorType.Agent && !thread.memberIds.includes(actor.id)) {
    throw new RelayError(ErrorCode.Forbidden, 'You are not a member of this thread');
  }
  return thread;
}
