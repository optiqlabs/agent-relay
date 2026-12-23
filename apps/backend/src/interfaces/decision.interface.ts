export interface Decision {
  threadId: string;
  /** The message that asked. */
  seq: number;
  approved: boolean;
  /** Sent to the agent with the decision. */
  note?: string | undefined;
}
