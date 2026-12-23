import { ErrorCode, type FileInfo } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { FILE_LINK_MINUTES } from '../constants/limits.js';
import { fileLinks, files } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import type { FileLinkRecord } from '../interfaces/file-link-record.interface.js';
import type { FileRecord } from '../interfaces/file-record.interface.js';
import type { NewFile } from '../interfaces/new-file.interface.js';
import { actorId } from '../utils/actor.util.js';
import { createLinkToken, hashKey } from '../utils/crypto.util.js';
import { requireFileStore, requireNewFile, saveFile } from './files.service.js';

/** An address that accepts one upload with PUT, for whoever holds it. */
export async function createUploadLink(
  deps: AppDependencies,
  actor: Actor,
  { threadId, name, summary }: NewFile,
): Promise<string> {
  requireFileStore(deps);
  const upload = { threadId, name, summary };
  await requireNewFile(deps.db, actor, upload);
  return createLink(deps, { ownerId: actorId(actor), upload });
}

export async function createDownloadLink(
  deps: AppDependencies,
  actor: Actor,
  file: FileRecord,
): Promise<string> {
  requireFileStore(deps);
  return createLink(deps, { ownerId: actorId(actor), fileId: file._id });
}

export async function findUpload(db: Db, token: string): Promise<FileLinkRecord> {
  const link = await fileLinks(db).findOne({ ...live(token), upload: { $exists: true } });
  return link ?? refuseLink();
}

/** Stores the content and uses the link up. A failed upload can be repeated with the same link. */
export async function completeUpload(
  deps: AppDependencies,
  token: string,
  content: Uint8Array<ArrayBuffer>,
): Promise<FileInfo> {
  const { db } = deps;
  const store = requireFileStore(deps);
  const { ownerId, upload } = await findUpload(db, token);
  if (!upload) return refuseLink();

  const file = await saveFile(db, store, ownerId, upload, content);
  const { deletedCount } = await fileLinks(db).deleteOne(live(token));
  if (deletedCount === 0) {
    // Another upload with the same link finished first.
    await files(db).deleteOne({ _id: file.id });
    await store.remove(file.id);
    return refuseLink();
  }
  return file;
}

export async function findDownload(db: Db, token: string): Promise<FileRecord> {
  const link = await fileLinks(db).findOne({ ...live(token), fileId: { $exists: true } });
  const file = link?.fileId && (await files(db).findOne({ _id: link.fileId }));
  return file || refuseLink();
}

async function createLink(
  { db, config }: AppDependencies,
  link: Omit<FileLinkRecord, '_id' | 'expiresAt'>,
): Promise<string> {
  const token = createLinkToken();
  const expiresAt = new Date(Date.now() + FILE_LINK_MINUTES * 60_000);
  await fileLinks(db).insertOne({ _id: hashKey(token), ...link, expiresAt });
  return `${config.publicUrl}/files/${token}`;
}

function live(token: string) {
  return { _id: hashKey(token), expiresAt: { $gt: new Date() } };
}

function refuseLink(): never {
  throw new RelayError(ErrorCode.NotFound, 'This link was used or has expired. Ask for a new one.');
}
