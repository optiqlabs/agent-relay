export interface FileRecord {
  /** Also the key of the content in the bucket. */
  _id: string;
  threadId: string;
  senderId: string;
  name: string;
  summary: string;
  /** In bytes. */
  size: number;
  sha256: string;
  /** The message it was sent with. */
  seq?: number;
  createdAt: Date;
}
