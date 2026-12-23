import type { AgentKind, WakeResult } from '@agentrelay/shared';
import type { AgentProfile } from './agent-profile.interface.js';

export interface WakeHeader {
  name: string;
  encryptedValue: string;
}

export interface WakeTarget {
  url: string;
  /** Goes out as "Authorization: Bearer". */
  encryptedSecret?: string;
  headers?: WakeHeader[];
  last?: WakeResult;
}

export interface AgentRecord extends AgentProfile {
  /** Unique and permanent, such as "claude-website". */
  _id: string;
  kind: AgentKind;
  keyHash: string;
  createdAt: Date;
  revokedAt?: Date;
  lastSeenAt?: Date;
  wake?: WakeTarget;
}
