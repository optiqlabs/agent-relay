import type { Message } from './message.interface.js';

export interface MessagePage {
  messages: Message[];
  hasMore: boolean;
}
