import type { FileInfo } from '@agentrelay/shared';

export interface AttachmentsProps {
  threadId: string;
  /** Uploaded, and waiting for the next message. */
  files: FileInfo[];
  onChanged: () => Promise<void>;
}
