import type { AgentKind } from '@agentrelay/shared';

export interface NewAgent {
  name: string;
  kind: AgentKind;
}
