import type { InboxFilter } from '@agentrelay/shared';

export interface InboxToolsProps {
  /** What is typed in the search. */
  text: string;
  filter: InboxFilter;
  agent: string;
  onText: (text: string) => void;
  onFilter: (filter: InboxFilter) => void;
  onAgent: (agent: string) => void;
}
