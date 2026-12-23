import type { Serialized, ThreadDetail } from '@agentrelay/shared';

export interface LimitsSectionProps {
  detail: Serialized<ThreadDetail>;
  onChanged: () => Promise<void>;
}
