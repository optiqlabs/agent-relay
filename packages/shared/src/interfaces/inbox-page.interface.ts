import type { InboxThread } from './inbox-thread.interface.js';

export interface InboxPage {
  threads: InboxThread[];
  hasMore: boolean;
}
