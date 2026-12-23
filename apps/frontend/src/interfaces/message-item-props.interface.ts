import type { Message, Serialized, ThreadMember } from '@agentrelay/shared';

export interface MessageItemProps {
  threadId: string;
  message: Serialized<Message>;
  members: ThreadMember[];
  canDecide: boolean;
  onDecided: () => Promise<void>;
  onRemoved: () => Promise<void>;
}
