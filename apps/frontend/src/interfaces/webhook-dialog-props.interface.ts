import type { Agent, Serialized } from '@agentrelay/shared';

export interface WebhookDialogProps {
  agent: Serialized<Agent>;
  onChanged: () => Promise<void>;
  onClose: () => void;
}
