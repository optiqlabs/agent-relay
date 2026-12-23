import type { ApprovalStatus } from '../enums/approval-status.enum.js';

export interface Message {
  /** Position in the thread, starting at 1. */
  seq: number;
  from: string;
  fromAgent: boolean;
  to: string[];
  body: string;
  /** True when the sender needs the recipients to do something. */
  action: boolean;
  /** Set when the sender asked the owner for a decision. */
  approval?: ApprovalStatus;
  createdAt: Date;
}
