import type { Agent, Serialized } from '@agentrelay/shared';

export interface EditAgentDialogProps {
  agent: Serialized<Agent>;
  onSaved: () => Promise<void>;
  onClose: () => void;
}
