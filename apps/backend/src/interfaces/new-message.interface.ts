export interface NewMessage {
  threadId: string;
  body: string;
  /** Defaults to every other member. */
  to?: string[] | undefined;
  /** True when the recipients must do something. */
  action: boolean;
  /** The same key always means the same message, so a retry is stored once. */
  idempotencyKey: string;
  done?: boolean | undefined;
  /** Asks the owner for a decision. The answer comes back as a message. */
  needsApproval?: boolean | undefined;
  /** Acknowledges in the same call. */
  ackUpTo?: number | undefined;
}
