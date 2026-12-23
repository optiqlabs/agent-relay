import type { AgentKind } from '@agentrelay/shared';

export interface WakeTarget {
  url: string;
  encryptedSecret: string;
}

export interface AgentRecord {
  /** The agent's unique name, such as "claude". */
  _id: string;
  kind: AgentKind;
  keyHash: string;
  createdAt: Date;
  revokedAt?: Date;
  wake?: WakeTarget;
}
