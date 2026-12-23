import type { ApprovalStatus } from '@agentrelay/shared';
import type { ActorType } from '../enums/actor-type.enum.js';

export interface MessageRecord {
  _id: string;
  threadId: string;
  seq: number;
  senderType: ActorType;
  senderId: string;
  to: string[];
  body: string;
  action: boolean;
  done: boolean;
  /** Set when the sender asked the owner for a decision. */
  approval?: ApprovalStatus;
  idempotencyKey: string;
  createdAt: Date;
}
