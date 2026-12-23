import type { Agent, Serialized } from '@agentrelay/shared';

export interface AgentSetupProps {
  agent: Serialized<Agent>;
  /** Only known right after it was made. */
  agentKey?: string | undefined;
  onChanged: () => Promise<void>;
  onClose: () => void;
}
