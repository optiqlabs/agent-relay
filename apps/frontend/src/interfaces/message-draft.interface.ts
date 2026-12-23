export interface MessageDraft {
  body: string;
  to: string[];
  /** Asks the recipients to act, which wakes them. */
  action: boolean;
  /** Stays the same when sending is tried again, so the message is stored once. */
  idempotencyKey: string;
}
