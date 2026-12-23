import type { ThreadSummary } from './thread-summary.interface.js';

/** A thread as the owner's inbox lists it. */
export interface InboxThread extends ThreadSummary {
  members: string[];
  updatedAt: Date;
  lastMessage?: { from: string; snippet: string };
  /** Requests that wait for the owner's decision. */
  approvals: number;
  /** Agents that were woken and have not acknowledged yet. */
  waitingFor: string[];
  /** Agents that did not answer. */
  silent: string[];
}
