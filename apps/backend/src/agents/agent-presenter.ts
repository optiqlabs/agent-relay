import type { Agent, WakeSettings } from '@agentrelay/shared';
import type { AgentRecord, WakeTarget } from '../interfaces/agent-record.interface.js';

/** What the owner sees of an agent. Keys and header values stay out. */
export function presentAgent(record: AgentRecord): Agent {
  const { _id, name, about, kind, groups, maxJobs, wake, revokedAt, deletedAt, lastSeenAt } =
    record;
  return {
    id: _id,
    name,
    about,
    kind,
    groups,
    maxJobs,
    ...(wake && { wake: presentWake(wake) }),
    ...(lastSeenAt && { lastSeenAt }),
    revoked: revokedAt !== undefined,
    deleted: deletedAt !== undefined,
    createdAt: record.createdAt,
  };
}

function presentWake({ url, encryptedSecret, headers = [], last }: WakeTarget): WakeSettings {
  return {
    url,
    hasSecret: encryptedSecret !== undefined,
    headers: headers.map(({ name }) => name),
    ...(last && { last }),
  };
}
