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
  idempotencyKey: string;
  createdAt: Date;
}
