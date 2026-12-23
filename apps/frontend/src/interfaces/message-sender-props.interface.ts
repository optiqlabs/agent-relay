import type { AgentKind } from '@agentrelay/shared';

export interface MessageSenderProps {
  /** Left out for the owner. */
  kind: AgentKind | undefined;
  /** Draws a pulse around the picture. */
  working?: boolean;
}
