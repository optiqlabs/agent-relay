import type { Collection, Db } from 'mongodb';
import type { AgentRecord } from '../interfaces/agent-record.interface.js';
import type { BriefRecord } from '../interfaces/brief-record.interface.js';
import type { CursorRecord } from '../interfaces/cursor-record.interface.js';
import type { DeliveryRecord } from '../interfaces/delivery-record.interface.js';
import type { MessageRecord } from '../interfaces/message-record.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';

export const agents = (db: Db): Collection<AgentRecord> => db.collection('agents');
export const threads = (db: Db): Collection<ThreadRecord> => db.collection('threads');
export const messages = (db: Db): Collection<MessageRecord> => db.collection('messages');
export const briefs = (db: Db): Collection<BriefRecord> => db.collection('briefs');
export const cursors = (db: Db): Collection<CursorRecord> => db.collection('cursors');
export const deliveries = (db: Db): Collection<DeliveryRecord> => db.collection('deliveries');
