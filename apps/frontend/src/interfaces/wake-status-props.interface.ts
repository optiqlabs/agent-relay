import type { Agent, Serialized } from '@agentrelay/shared';

export interface WakeStatusProps {
  agent: Serialized<Agent>;
  onChanged: () => Promise<void>;
}
