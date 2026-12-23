import type { ThreadLimits, ThreadStatus } from '@agentrelay/shared';

export interface ThreadLock {
  token: string;
  until: Date;
}

export interface ThreadClaim {
  agentId: string;
  until: Date;
}

export interface ThreadRecord {
  _id: string;
  title: string;
  memberIds: string[];
  status: ThreadStatus;
  limits: ThreadLimits;
  /** Turns are counted from messages after this number. */
  turnsFromSeq: number;
  /** Estimated tokens sent to agents in total. */
  tokensServed: number;
  /** The total when the limit was last reset. */
  tokensFrom: number;
  /** The last message whose effect on the status has been applied. */
  settledSeq: number;
  claim?: ThreadClaim;
  lock?: ThreadLock;
  createdAt: Date;
  updatedAt: Date;
  /** When the owner last removed something from it. */
  redactedAt?: Date;
  /** Changes up to this time are in the archive. */
  archivedAt?: Date;
}
