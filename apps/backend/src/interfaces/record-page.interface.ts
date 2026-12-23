import type { MessageRecord } from './message-record.interface.js';

export interface RecordPage {
  records: MessageRecord[];
  hasMore: boolean;
}
