import type { ThreadStatus } from '../enums/thread-status.enum.js';

/** A thread whose title or brief matches a search. */
export interface ThreadHit {
  threadId: string;
  title: string;
  status: ThreadStatus;
  /** From the brief, around the match. */
  snippet: string;
  updatedAt: Date;
}
