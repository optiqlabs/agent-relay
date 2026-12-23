import type { Agent, Serialized } from '@agentrelay/shared';

export interface AgentItemProps {
  agent: Serialized<Agent>;
  /** The key right after it was made with the agent. Opens the setup steps. */
  newKey?: string | undefined;
  onChanged: () => Promise<void>;
}
