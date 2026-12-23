import type { AgentDialog } from '../enums/agent-dialog.enum';

export interface AgentMenuProps {
  /** The agent's name, for screen readers. */
  name: string;
  items: { label: string; opens: AgentDialog }[];
  onPick: (dialog: AgentDialog) => void;
}
