import type { ThreadFile } from './thread-file.interface.js';

/** A file with the thread it belongs to. */
export interface SharedFile extends ThreadFile {
  threadId: string;
  title: string;
}
