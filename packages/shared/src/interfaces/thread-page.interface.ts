import type { ThreadStatus } from '../enums/thread-status.enum.js';
import type { Brief } from './brief.interface.js';
import type { Message } from './message.interface.js';
import type { Receipt } from './receipt.interface.js';

export interface ThreadPage {
  title: string;
  status: ThreadStatus;
  /** Left out when the reader already holds this version. */
  brief?: Brief;
  messages: Message[];
  hasMore: boolean;
  /** Who has read or acknowledged the reader's own latest message. */
  receipts: Receipt[];
}
