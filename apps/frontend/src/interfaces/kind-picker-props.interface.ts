import type { AgentKind } from '@agentrelay/shared';

export interface KindPickerProps {
  value: AgentKind;
  onChange: (kind: AgentKind) => void;
}
