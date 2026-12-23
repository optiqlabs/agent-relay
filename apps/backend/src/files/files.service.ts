import { createHash } from 'node:crypto';
import {
  ErrorCode,
  ThreadStatus,
  type FileInfo,
  type SharedFile,
  type ThreadFile,
} from '@agentrelay/shared';
import type { Db, Filter } from 'mongodb';
import {
  FILE_LIST_SIZE,
  MAX_THREAD_FILE_BYTES,
  MAX_WAITING_FILES,
  MAX_FILE_BYTES,
  MAX_FILE_NAME_LENGTH,
  MAX_FILE_SUMMARY_LENGTH,
  SEARCH_TIMEOUT_MS,
} from '../constants/limits.js';
import { files } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import type { FileRecord } from '../interfaces/file-record.interface.js';
import type { FileStore } from '../interfaces/file-store.interface.js';
import type { MessageRecord } from '../interfaces/message-record.interface.js';
import type { NewFile } from '../interfaces/new-file.interface.js';
import { listTitles } from '../threads/thread-titles.js';
import { requireThread } from '../threads/thread-access.js';
import { newId } from '../utils/id.util.js';
import { printable } from '../utils/terminal.util.js';
import { requireText } from '../utils/validation.util.js';

export function requireFileStore({ files: store }: Pick<AppDependencies, 'files'>): FileStore {
  if (!store) throw new RelayError(ErrorCode.Invalid, 'Files are not set up on this relay');
  return store;
}

/** Checks a new file's details before its content arrives. */
export async function requireNewFile(db: Db, actor: Actor, file: NewFile): Promise<void> {
  requireText('name', file.name, MAX_FILE_NAME_LENGTH);
  if (/[/\\]/.test(file.name) || printable(file.name) !== file.name || /[\n\t]/.test(file.name)) {
    throw new RelayError(ErrorCode.Invalid, 'name is a file name, without folders or line breaks');
  }
  // These can make "page-gnp.html" look like a picture.
  if (/\p{Bidi_Control}/u.test(file.name) || !file.name.isWellFormed()) {
    throw new RelayError(ErrorCode.Invalid, 'name has characters that hide how it really reads');
  }
  if (file.summary.length > MAX_FILE_SUMMARY_LENGTH) {
    throw new RelayError(
      ErrorCode.Invalid,
      `summary is longer than ${MAX_FILE_SUMMARY_LENGTH} characters`,
    );
  }
  const { status } = await requireThread(db, actor, file.threadId);
  if (status === ThreadStatus.Done) {
    throw new RelayError(ErrorCode.Invalid, 'This thread is finished');
  }
}

/** Stores a file whose details were checked. It is sent with the sender's next message. */
export async function saveFile(
  db: Db,
  store: FileStore,
  senderId: string,
  file: NewFile,
  content: Uint8Array<ArrayBuffer>,
): Promise<FileInfo> {
  if (content.length === 0) throw new RelayError(ErrorCode.Invalid, 'The file is empty');
  if (content.length > MAX_FILE_BYTES) {
    throw new RelayError(ErrorCode.Invalid, `A file has at most ${MAX_FILE_BYTES} bytes`);
  }

  await requireRoom(db, file.threadId, senderId, content.length);

  const record: FileRecord = {
    _id: newId('file'),
    threadId: file.threadId,
    senderId,
    name: file.name,
    summary: file.summary,
    size: content.length,
    sha256: createHash('sha256').update(content).digest('hex'),
    createdAt: new Date(),
  };
  await store.put(record._id, content);
  await files(db).insertOne(record);
  return toFileInfo(record);
}

/** Keeps one thread from filling the bucket. */
async function requireRoom(
  db: Db,
  threadId: string,
  senderId: string,
  size: number,
): Promise<void> {
  const waiting = await files(db).countDocuments({ threadId, senderId, seq: { $exists: false } });
  if (waiting >= MAX_WAITING_FILES) {
    throw new RelayError(
      ErrorCode.Invalid,
      `${waiting} files wait for your next message. Send it before you add more`,
    );
  }
  const [stored] = await files(db)
    .aggregate<{ bytes: number }>([
      { $match: { threadId } },
      { $group: { _id: null, bytes: { $sum: '$size' } } },
    ])
    .toArray();
  if ((stored?.bytes ?? 0) + size > MAX_THREAD_FILE_BYTES) {
    throw new RelayError(ErrorCode.Invalid, 'The files of this thread take up too much space');
  }
}

/** Ties the sender's waiting files to a message. Repeating it for the same message is safe. */
export async function sendFiles(
  db: Db,
  { threadId, senderId, seq, createdAt }: MessageRecord,
): Promise<void> {
  await files(db).updateMany(
    { threadId, senderId, seq: { $exists: false }, createdAt: { $lte: createdAt } },
    { $set: { seq } },
  );
}

/** The files of the given messages, by message number. */
export async function listSentFiles(
  db: Db,
  threadId: string,
  seqs: number[],
): Promise<Map<number, FileInfo[]>> {
  const found = await files(db)
    .find({ threadId, seq: { $in: seqs } })
    .sort({ createdAt: 1 })
    .toArray();
  const bySeq = new Map<number, FileInfo[]>();
  for (const record of found) {
    if (record.seq === undefined) continue;
    bySeq.set(record.seq, [...(bySeq.get(record.seq) ?? []), toFileInfo(record)]);
  }
  return bySeq;
}

export async function listThreadFiles(db: Db, threadId: string): Promise<ThreadFile[]> {
  const found = await files(db)
    .find({ threadId })
    .sort({ createdAt: -1 })
    .limit(FILE_LIST_SIZE)
    .toArray();
  return found.map(toThreadFile);
}

/** Files of all threads, newest first, for the owner. */
export async function listSharedFiles(
  db: Db,
  filter: Filter<FileRecord>,
  limit = FILE_LIST_SIZE,
): Promise<SharedFile[]> {
  const found = await files(db)
    .find({ ...filter, seq: { $exists: true } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .maxTimeMS(SEARCH_TIMEOUT_MS)
    .toArray();
  const titles = await listTitles(
    db,
    found.map(({ threadId }) => threadId),
  );
  return found.map((record) => ({
    ...toThreadFile(record),
    threadId: record.threadId,
    title: titles.get(record.threadId) ?? '',
  }));
}

/** Loads a file the actor may read: one in a thread it can see. */
export async function requireFile(db: Db, actor: Actor, fileId: string): Promise<FileRecord> {
  const file = await files(db).findOne({ _id: fileId });
  if (!file) throw new RelayError(ErrorCode.NotFound, 'There is no file with this ID');
  await requireThread(db, actor, file.threadId);
  return file;
}

function toThreadFile(record: FileRecord): ThreadFile {
  return {
    ...toFileInfo(record),
    from: record.senderId,
    sha256: record.sha256,
    ...(record.seq !== undefined && { seq: record.seq }),
    createdAt: record.createdAt,
  };
}

function toFileInfo({ _id, name, size, summary }: FileRecord): FileInfo {
  return { id: _id, name, size, summary };
}
