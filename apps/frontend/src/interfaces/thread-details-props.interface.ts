import type { Serialized, ThreadDetail } from '@agentrelay/shared';

export interface ThreadDetailsProps {
  detail: Serialized<ThreadDetail>;
  onChanged: () => Promise<void>;
  onClose: () => void;
}
