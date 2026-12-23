import type { Agent, Serialized } from '@agentrelay/shared';

export interface AgentItemProps {
  agent: Serialized<Agent>;
  /** Opens the setup steps, with the key when it was just made. */
  onSetup: (key?: string) => void;
  onChanged: () => Promise<void>;
}
