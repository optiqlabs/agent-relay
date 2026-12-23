export interface ThreadMember {
  id: string;
  /** Number of the last message it has read. */
  readSeq: number;
  /** Number of the last message it has acknowledged. */
  ackSeq: number;
}
