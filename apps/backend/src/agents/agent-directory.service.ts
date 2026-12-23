import { ErrorCode } from '@agentrelay/shared';
import type { Db, Filter } from 'mongodb';
import { agents } from '../database/collections.js';
import { ActorType } from '../enums/actor-type.enum.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { AgentRecord } from '../interfaces/agent-record.interface.js';

const ACTIVE = { revokedAt: { $exists: false } };

/** The agents someone may start a thread with: all for the owner, and its groups for an agent. */
export async function listReachable(db: Db, actor: Actor): Promise<AgentRecord[]> {
  const filter: Filter<AgentRecord> = { ...ACTIVE };
  if (actor.type === ActorType.Agent) {
    const self = await agents(db).findOne({ _id: actor.id });
    filter._id = { $ne: actor.id };
    filter.groups = { $in: self?.groups ?? [] };
  }
  return agents(db).find(filter).sort({ _id: 1 }).toArray();
}

export async function requireReachable(db: Db, actor: Actor, agentIds: string[]): Promise<void> {
  const known = (await listReachable(db, actor)).map(({ _id }) => _id);
  const unknown = agentIds.filter((id) => !known.includes(id));
  if (unknown.length > 0) {
    throw new RelayError(
      ErrorCode.Invalid,
      `You cannot start a thread with ${unknown.join(', ')}. Choose from: ${known.join(', ') || 'nobody yet'}`,
    );
  }
}
