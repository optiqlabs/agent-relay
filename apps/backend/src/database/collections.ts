import type { Collection, Db } from 'mongodb';
import type { ActivityRecord } from '../interfaces/activity-record.interface.js';
import type { AgentRecord } from '../interfaces/agent-record.interface.js';
import type { ArchiveRecord } from '../interfaces/archive-record.interface.js';
import type { BriefRecord } from '../interfaces/brief-record.interface.js';
import type { CursorRecord } from '../interfaces/cursor-record.interface.js';
import type { DeliveryRecord } from '../interfaces/delivery-record.interface.js';
import type { FileLinkRecord } from '../interfaces/file-link-record.interface.js';
import type { FileRecord } from '../interfaces/file-record.interface.js';
import type { MessageRecord } from '../interfaces/message-record.interface.js';
import type { OwnerRecord } from '../interfaces/owner-record.interface.js';
import type { ReservationRecord } from '../interfaces/reservation-record.interface.js';
import type { SessionRecord } from '../interfaces/session-record.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';

export const activity = (db: Db): Collection<ActivityRecord> => db.collection('activity');
export const owners = (db: Db): Collection<OwnerRecord> => db.collection('owners');
export const sessions = (db: Db): Collection<SessionRecord> => db.collection('sessions');
export const agents = (db: Db): Collection<AgentRecord> => db.collection('agents');
export const threads = (db: Db): Collection<ThreadRecord> => db.collection('threads');
export const messages = (db: Db): Collection<MessageRecord> => db.collection('messages');
export const briefs = (db: Db): Collection<BriefRecord> => db.collection('briefs');
export const cursors = (db: Db): Collection<CursorRecord> => db.collection('cursors');
export const files = (db: Db): Collection<FileRecord> => db.collection('files');
export const fileLinks = (db: Db): Collection<FileLinkRecord> => db.collection('fileLinks');
export const reservations = (db: Db): Collection<ReservationRecord> =>
  db.collection('reservations');
export const archive = (db: Db): Collection<ArchiveRecord> => db.collection('archive');
export const deliveries = (db: Db): Collection<DeliveryRecord> => db.collection('deliveries');
