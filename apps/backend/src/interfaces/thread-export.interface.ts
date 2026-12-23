import type { BriefRecord } from './brief-record.interface.js';
import type { FileRecord } from './file-record.interface.js';
import type { MessageRecord } from './message-record.interface.js';
import type { ThreadRecord } from './thread-record.interface.js';

/** All that is kept of a thread for reading. */
export interface ThreadExport {
  thread: ThreadRecord;
  /** Newest first. */
  briefs: BriefRecord[];
  /** Oldest first. */
  messages: MessageRecord[];
  files: FileRecord[];
}
