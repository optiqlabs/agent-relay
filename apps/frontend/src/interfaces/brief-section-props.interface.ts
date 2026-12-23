import type { Brief } from '@agentrelay/shared';

export interface BriefSectionProps {
  threadId: string;
  brief: Brief;
  onChanged: () => Promise<void>;
}
