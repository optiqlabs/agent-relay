export interface MessageComposerProps {
  threadId: string;
  members: string[];
  paused: boolean;
  onSent: () => Promise<void>;
}
