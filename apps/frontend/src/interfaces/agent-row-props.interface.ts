import type { Agent, Serialized } from '@agentrelay/shared';

export interface AgentRowProps {
  agent: Serialized<Agent>;
  /** The key right after it was made with the agent. Opens the setup steps. */
  newKey?: string | undefined;
  onChanged: () => Promise<void>;
}
