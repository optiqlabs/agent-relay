import type { AgentKind } from '../enums/agent-kind.enum.js';

export interface Agent {
  id: string;
  kind: AgentKind;
  canBeWoken: boolean;
  revoked: boolean;
  createdAt: Date;
}
