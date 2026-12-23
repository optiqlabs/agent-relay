export interface Message {
  /** Position in the thread, starting at 1. */
  seq: number;
  from: string;
  fromAgent: boolean;
  to: string[];
  body: string;
  /** True when the sender needs the recipients to do something. */
  action: boolean;
  createdAt: Date;
}
