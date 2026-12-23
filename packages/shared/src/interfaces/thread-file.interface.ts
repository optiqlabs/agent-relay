import type { FileInfo } from './file-info.interface.js';

export interface ThreadFile extends FileInfo {
  from: string;
  /** SHA-256 checksum in hexadecimal. */
  sha256: string;
  /** The message it was sent with. Missing while the sender has not posted since the upload. */
  seq?: number;
  createdAt: Date;
}
