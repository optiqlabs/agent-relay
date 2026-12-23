import type { AgentKind, AgentKey } from '@agentrelay/shared';

export interface AddAgentDialogProps {
  onAdded: (key: AgentKey, kind: AgentKind) => void;
  onClose: () => void;
}
