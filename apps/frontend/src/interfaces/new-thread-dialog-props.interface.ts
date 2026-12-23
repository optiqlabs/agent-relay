import type { Agent, Serialized } from '@agentrelay/shared';

export interface NewThreadDialogProps {
  agents: Serialized<Agent[]>;
  onClose: () => void;
}
