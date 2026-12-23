import { ActivityEvent, ErrorCode } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { recordActivity } from '../activity/activity.service.js';
import { latestBrief } from '../briefs/briefs.service.js';
import { REDACTED_TEXT } from '../constants/redaction.js';
import { briefs, files, messages, threads } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import type { FileStore } from '../interfaces/file-store.interface.js';

/** Removes the text of a message for good. Its number, sender and time stay. */
export async function redactMessage(db: Db, threadId: string, seq: number): Promise<void> {
  const { matchedCount } = await messages(db).updateOne(
    { threadId, seq },
    { $set: { body: REDACTED_TEXT, redacted: true } },
  );
  if (matchedCount === 0) {
    throw new RelayError(ErrorCode.NotFound, 'There is no message with this number');
  }
  await noteRedaction(db, ActivityEvent.MessageRedacted, threadId);
}

/** Removes the text of an older brief. The current one is edited first, so agents keep a brief. */
export async function redactBrief(db: Db, threadId: string, version: number): Promise<void> {
  const current = await latestBrief(db, threadId);
  if (version >= current.version) {
    throw new RelayError(
      ErrorCode.Invalid,
      'Save a new version of the brief first, then remove this one',
    );
  }
  await briefs(db).updateOne({ threadId, version }, { $set: { text: REDACTED_TEXT } });
  await noteRedaction(db, ActivityEvent.BriefRedacted, threadId);
}

/** Deletes a file and its content, whether it was sent or not. */
export async function removeFile(db: Db, store: FileStore, fileId: string): Promise<void> {
  const file = await files(db).findOne({ _id: fileId });
  if (!file) throw new RelayError(ErrorCode.NotFound, 'This file was already removed');
  // The content goes first: if that fails, the file is still listed and can be removed again.
  await store.remove(fileId);
  await files(db).deleteOne({ _id: fileId });
  await noteRedaction(db, ActivityEvent.FileRemoved, file.threadId);
}

/** Also tells the archive that its copy of the thread is out of date. */
async function noteRedaction(db: Db, event: ActivityEvent, threadId: string): Promise<void> {
  await threads(db).updateOne({ _id: threadId }, { $set: { redactedAt: new Date() } });
  await recordActivity(db, event, threadId);
}
