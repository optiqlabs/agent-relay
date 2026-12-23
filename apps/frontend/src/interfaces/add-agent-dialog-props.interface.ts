import type { AgentKey } from '@agentrelay/shared';

export interface AddAgentDialogProps {
  onAdded: (key: AgentKey) => Promise<void>;
  onClose: () => void;
}
