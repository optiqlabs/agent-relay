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
  /** Acknowledges in the same call. */
  ackUpTo?: number | undefined;
}
