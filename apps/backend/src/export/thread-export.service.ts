import { ErrorCode } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { briefs, files, messages, threads } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import type { ThreadExport } from '../interfaces/thread-export.interface.js';

export async function loadThreadExport(db: Db, threadId: string): Promise<ThreadExport> {
  const thread = await threads(db).findOne({ _id: threadId });
  if (!thread) throw new RelayError(ErrorCode.NotFound, 'There is no thread with this ID');

  const [briefRecords, messageRecords, fileRecords] = await Promise.all([
    briefs(db).find({ threadId }).sort({ version: -1 }).toArray(),
    messages(db).find({ threadId }).sort({ seq: 1 }).toArray(),
    files(db)
      .find({ threadId, seq: { $exists: true } })
      .sort({ createdAt: 1 })
      .toArray(),
  ]);
  return { thread, briefs: briefRecords, messages: messageRecords, files: fileRecords };
}
