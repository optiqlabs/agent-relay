export interface BriefUpdate {
  threadId: string;
  /** The version the author read. */
  expectedVersion: number;
  text: string;
}
