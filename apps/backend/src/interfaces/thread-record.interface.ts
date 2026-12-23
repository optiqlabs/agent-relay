import type { ThreadStatus } from '@agentrelay/shared';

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
  /** Agent messages that ask for action before the thread pauses. */
  turnLimit: number;
  /** Turns are counted from messages after this number. */
  turnsFromSeq: number;
  /** The last message whose effect on the status has been applied. */
  settledSeq: number;
  claim?: ThreadClaim;
  lock?: ThreadLock;
  createdAt: Date;
  updatedAt: Date;
}
