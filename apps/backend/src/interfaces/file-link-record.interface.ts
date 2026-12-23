import type { NewFile } from './new-file.interface.js';

/** A short-lived address that works without a key. */
export interface FileLinkRecord {
  /** Hash of the secret part of the address. */
  _id: string;
  /** The agent it was made for, or the owner. */
  ownerId: string;
  /** Set on a link that accepts one upload. */
  upload?: NewFile;
  /** Set on a link that downloads this file. */
  fileId?: string;
  expiresAt: Date;
}
