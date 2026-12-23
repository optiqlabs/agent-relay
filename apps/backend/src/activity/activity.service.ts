import type { Activity, ActivityEvent } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { ACTIVITY_PAGE_SIZE } from '../constants/limits.js';
import { activity } from '../database/collections.js';
import { newId } from '../utils/id.util.js';

/** Notes what the owner did. Entries are only added. */
export async function recordActivity(db: Db, event: ActivityEvent, target: string): Promise<void> {
  await activity(db).insertOne({ _id: newId('act'), event, target, at: new Date() });
}

export async function hasActivity(
  db: Db,
  event: ActivityEvent,
  target: string,
  since: Date,
): Promise<boolean> {
  return (await activity(db).countDocuments({ event, target, at: { $gt: since } })) > 0;
}

export async function listActivity(db: Db, before?: Date): Promise<Activity[]> {
  const found = await activity(db)
    .find(before ? { at: { $lt: before } } : {})
    .sort({ at: -1 })
    .limit(ACTIVITY_PAGE_SIZE)
    .toArray();
  return found.map(({ _id, ...entry }) => ({ id: _id, ...entry }));
}
