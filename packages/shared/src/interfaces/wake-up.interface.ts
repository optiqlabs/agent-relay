import type { DeliveryStatus } from '../enums/delivery-status.enum.js';

export interface WakeUp {
  id: string;
  agentId: string;
  /** The message the agent was woken for. */
  seq: number;
  status: DeliveryStatus;
  attempts: number;
  lastAttemptAt: Date;
  lastResult?: string;
}
