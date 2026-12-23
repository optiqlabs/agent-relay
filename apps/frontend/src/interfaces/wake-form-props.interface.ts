import type { Agent, Serialized } from '@agentrelay/shared';

export interface WakeFormProps {
  agent: Serialized<Agent>;
  onSaved: () => Promise<void>;
}
