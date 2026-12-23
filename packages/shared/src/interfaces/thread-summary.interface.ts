import type { ThreadStatus } from '../enums/thread-status.enum.js';

export interface ThreadSummary {
  threadId: string;
  title: string;
  status: ThreadStatus;
  /** Messages from others that the reader has not opened. */
  unread: number;
  /** Messages addressed to the reader that it has not acknowledged. */
  unacked: number;
  /** True when the relay expects the reader to work on this thread now. */
  yourTurn?: true;
}
