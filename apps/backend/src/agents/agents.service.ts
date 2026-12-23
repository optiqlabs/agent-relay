import { ActivityEvent, ErrorCode, type Agent, type AgentKey } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { recordActivity } from '../activity/activity.service.js';
import { LAST_SEEN_STEP_MS } from '../constants/agents.js';
import { agents, fileLinks } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import type { AgentProfile } from '../interfaces/agent-profile.interface.js';
import type { AgentRecord } from '../interfaces/agent-record.interface.js';
import type { NewAgent } from '../interfaces/new-agent.interface.js';
import { createAgentKey, hashKey } from '../utils/crypto.util.js';
import { isDuplicateKeyError } from '../utils/mongo-error.util.js';
import { presentAgent } from './agent-presenter.js';
import { agentIdFrom, checkProfile, numberedId } from './agent-profile.js';
import { endWork, leaveThreads } from './agent-work.service.js';

const KEPT = { deletedAt: { $exists: false } };

export async function createAgent(db: Db, agent: NewAgent): Promise<AgentKey> {
  const profile = checkProfile(agent);
  const agentId = await freeId(db, agentIdFrom(profile.name));
  const key = createAgentKey();
  try {
    await agents(db).insertOne({
      _id: agentId,
      ...profile,
      kind: agent.kind,
      keyHash: hashKey(key),
      createdAt: new Date(),
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new RelayError(ErrorCode.Invalid, `An agent with the ID "${agentId}" already exists`);
    }
    throw error;
  }
  await recordActivity(db, ActivityEvent.AgentAdded, agentId);
  return { agentId, key };
}

/** The ID of a deleted agent stays taken, so a new agent never gets its messages or its address. */
async function freeId(db: Db, wanted: string): Promise<string> {
  let id = wanted;
  for (let number = 2; await isDeleted(db, id); number += 1) id = numberedId(wanted, number);
  return id;
}

async function isDeleted(db: Db, agentId: string): Promise<boolean> {
  return (await agents(db).countDocuments({ _id: agentId, deletedAt: { $exists: true } })) === 1;
}

/** Changes what people and other agents see. The ID and the key stay. */
export async function updateAgent(db: Db, agentId: string, profile: AgentProfile): Promise<void> {
  const result = await agents(db).updateOne(
    { _id: agentId, ...KEPT },
    { $set: checkProfile(profile) },
  );
  requireAgentFound(result.matchedCount, agentId);
  await recordActivity(db, ActivityEvent.AgentChanged, agentId);
}

export async function listAgents(db: Db): Promise<Agent[]> {
  const found = await agents(db).find().sort({ createdAt: 1 }).toArray();
  return found.map(presentAgent);
}

export async function requireActiveAgent(db: Db, agentId: string): Promise<AgentRecord> {
  const agent = await agents(db).findOne({ _id: agentId, revokedAt: { $exists: false } });
  return agent ?? refuseAgent(agentId);
}

/** Finds the agent behind an Authorization header. */
export async function authenticate(db: Db, authorization?: string): Promise<AgentRecord | null> {
  const key = /^Bearer (\S+)$/i.exec(authorization ?? '')?.[1];
  if (!key) return null;
  const agent = await agents(db).findOne({
    keyHash: hashKey(key),
    revokedAt: { $exists: false },
  });
  if (agent) await saveContact(db, agent);
  return agent;
}

/** Tells the owner that the agent's connection works. */
async function saveContact(db: Db, { _id, lastSeenAt }: AgentRecord): Promise<void> {
  const now = new Date();
  if (lastSeenAt && now.getTime() - lastSeenAt.getTime() < LAST_SEEN_STEP_MS) return;
  await agents(db).updateOne({ _id }, { $set: { lastSeenAt: now } });
}

/** Replaces the key at once. It also restores a revoked agent. */
export async function rotateKey(db: Db, agentId: string): Promise<AgentKey> {
  const key = createAgentKey();
  const result = await agents(db).updateOne(
    { _id: agentId, ...KEPT },
    { $set: { keyHash: hashKey(key) }, $unset: { revokedAt: '' } },
  );
  requireAgentFound(result.matchedCount, agentId);
  await fileLinks(db).deleteMany({ ownerId: agentId });
  await recordActivity(db, ActivityEvent.KeyRotated, agentId);
  return { agentId, key };
}

export async function revokeAgent(db: Db, agentId: string): Promise<void> {
  const result = await agents(db).updateOne(
    { _id: agentId, ...KEPT },
    { $set: { revokedAt: new Date() }, $unset: { wake: '' } },
  );
  requireAgentFound(result.matchedCount, agentId);
  await endWork(db, agentId);
  await recordActivity(db, ActivityEvent.AgentRevoked, agentId);
}

/** Removes an agent for good. Repeating it finishes a first attempt that stopped halfway. */
export async function deleteAgent(db: Db, agentId: string): Promise<void> {
  const now = new Date();
  const result = await agents(db).updateOne(
    { _id: agentId },
    {
      // The hash of a key that nobody has, because every agent needs a hash of its own.
      $set: { revokedAt: now, deletedAt: now, keyHash: hashKey(createAgentKey()), groups: [] },
      $unset: { wake: '' },
    },
  );
  requireAgentFound(result.matchedCount, agentId);
  await endWork(db, agentId);
  await leaveThreads(db, agentId);
  await recordActivity(db, ActivityEvent.AgentDeleted, agentId);
}

function requireAgentFound(matchedCount: number, agentId: string): void {
  if (matchedCount === 0) refuseAgent(agentId);
}

function refuseAgent(agentId: string): never {
  throw new RelayError(ErrorCode.NotFound, `There is no active agent with the ID "${agentId}"`);
}
