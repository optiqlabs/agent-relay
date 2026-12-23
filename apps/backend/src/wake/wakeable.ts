import { SCHEDULED_KINDS } from '@agentrelay/shared';
import type { Filter } from 'mongodb';
import type { AgentRecord } from '../interfaces/agent-record.interface.js';

/** Agents that learn about new work: through a webhook, or on a schedule of their own. */
export const WAKEABLE: Filter<AgentRecord> = {
  revokedAt: { $exists: false },
  $or: [{ wake: { $exists: true } }, { kind: { $in: SCHEDULED_KINDS } }],
};
