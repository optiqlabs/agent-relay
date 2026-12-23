import { ActivityEvent, ErrorCode, type Agent, type AgentKey } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { recordActivity } from '../activity/activity.service.js';
import { OWNER_ID } from '../constants/owner.js';
import { agents, fileLinks, reservations } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import type { AgentRecord } from '../interfaces/agent-record.interface.js';
import type { NewAgent } from '../interfaces/new-agent.interface.js';
import { createAgentKey, encrypt, hashKey } from '../utils/crypto.util.js';
import { isDuplicateKeyError } from '../utils/mongo-error.util.js';

const NAME_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/;

export async function createAgent(db: Db, { name, kind }: NewAgent): Promise<AgentKey> {
  if (!NAME_PATTERN.test(name) || name === OWNER_ID) {
    throw new RelayError(
      ErrorCode.Invalid,
      'An agent name has 1 to 32 lowercase letters, digits or hyphens, and cannot be "owner"',
    );
  }

  const key = createAgentKey();
  try {
    await agents(db).insertOne({ _id: name, kind, keyHash: hashKey(key), createdAt: new Date() });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new RelayError(ErrorCode.Invalid, `An agent named "${name}" already exists`);
    }
    throw error;
  }
  await recordActivity(db, ActivityEvent.AgentAdded, name);
  return { agentId: name, key };
}

export async function listAgents(db: Db): Promise<Agent[]> {
  const found = await agents(db).find().sort({ _id: 1 }).toArray();
  return found.map(({ _id, kind, wake, revokedAt, createdAt }) => ({
    id: _id,
    kind,
    canBeWoken: wake !== undefined,
    revoked: revokedAt !== undefined,
    createdAt,
  }));
}

/** Finds the agent behind an Authorization header. */
export async function authenticate(db: Db, authorization?: string): Promise<AgentRecord | null> {
  const key = /^Bearer (\S+)$/i.exec(authorization ?? '')?.[1];
  if (!key) return null;
  return agents(db).findOne({ keyHash: hashKey(key), revokedAt: { $exists: false } });
}

/** Replaces the key at once. It also restores a revoked agent. */
export async function rotateKey(db: Db, agentId: string): Promise<AgentKey> {
  const key = createAgentKey();
  const result = await agents(db).updateOne(
    { _id: agentId },
    { $set: { keyHash: hashKey(key) }, $unset: { revokedAt: '' } },
  );
  requireAgentFound(result.matchedCount, agentId);
  await fileLinks(db).deleteMany({ ownerId: agentId });
  await recordActivity(db, ActivityEvent.KeyRotated, agentId);
  return { agentId, key };
}

export async function revokeAgent(db: Db, agentId: string): Promise<void> {
  const result = await agents(db).updateOne(
    { _id: agentId },
    { $set: { revokedAt: new Date() }, $unset: { wake: '' } },
  );
  requireAgentFound(result.matchedCount, agentId);
  await Promise.all([
    fileLinks(db).deleteMany({ ownerId: agentId }),
    reservations(db).deleteMany({ agentId }),
  ]);
  await recordActivity(db, ActivityEvent.AgentRevoked, agentId);
}

export async function setWake(
  db: Db,
  masterKey: Buffer,
  agentId: string,
  { url, secret }: { url: string; secret: string },
): Promise<void> {
  if (!URL.canParse(url) || new URL(url).protocol !== 'https:') {
    throw new RelayError(ErrorCode.Invalid, 'The wake URL must start with https://');
  }
  if (!/^\S+$/.test(secret)) {
    throw new RelayError(ErrorCode.Invalid, 'The wake secret is empty or contains spaces');
  }
  const result = await agents(db).updateOne(
    { _id: agentId, revokedAt: { $exists: false } },
    { $set: { wake: { url, encryptedSecret: encrypt(masterKey, secret) } } },
  );
  requireAgentFound(result.matchedCount, agentId);
  await recordActivity(db, ActivityEvent.WakeChanged, agentId);
}

function requireAgentFound(matchedCount: number, agentId: string): void {
  if (matchedCount === 0) {
    throw new RelayError(ErrorCode.NotFound, `There is no active agent named "${agentId}"`);
  }
}
