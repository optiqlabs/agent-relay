export interface ReadRequest {
  threadId: string;
  /** The brief version the reader already holds. */
  haveBriefVersion?: number | undefined;
  /** Continues a long read after this message number. */
  after?: number | undefined;
  /** Pages back through older messages, including the reader's own. */
  before?: number | undefined;
}
