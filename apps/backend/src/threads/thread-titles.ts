import type { Db } from 'mongodb';
import { threads } from '../database/collections.js';

export async function listTitles(db: Db, threadIds: string[]): Promise<Map<string, string>> {
  const found = await threads(db)
    .find({ _id: { $in: threadIds } }, { projection: { title: 1 } })
    .toArray();
  return new Map(found.map(({ _id, title }) => [_id, title]));
}
