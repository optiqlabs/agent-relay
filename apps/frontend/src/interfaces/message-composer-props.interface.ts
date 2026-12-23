import type { FileInfo } from '@agentrelay/shared';

export interface MessageComposerProps {
  threadId: string;
  members: string[];
  /** The owner's files that wait for the next message. */
  files: FileInfo[];
  paused: boolean;
  onChanged: () => Promise<void>;
}
