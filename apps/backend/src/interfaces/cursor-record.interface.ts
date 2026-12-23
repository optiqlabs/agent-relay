/** How far one reader has got in one thread. */
export interface CursorRecord {
  _id: string;
  threadId: string;
  readerId: string;
  readSeq: number;
  ackSeq: number;
}
