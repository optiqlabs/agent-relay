import type { InboxFilter } from '@agentrelay/shared';

export interface ThreadListProps {
  filter: InboxFilter;
  agent: string;
  onFilter: (filter: InboxFilter) => void;
  onAgent: (agent: string) => void;
}
