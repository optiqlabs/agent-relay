import type { DeliveryStatus } from '../enums/delivery-status.enum.js';

/** One wake-up of one agent for one thread. Its ID is the event ID the agent receives. */
export interface DeliveryRecord {
  _id: string;
  threadId: string;
  agentId: string;
  /** The message the agent was woken for. */
  seq: number;
  status: DeliveryStatus;
  attempts: number;
  lastAttemptAt: Date;
  /** What the last attempt returned, such as "HTTP 200". */
  lastResult?: string;
  createdAt: Date;
}
