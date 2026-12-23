import type { AgentKind } from '@agentrelay/shared';

/** The ID is made from the name. What is left out gets its default. */
export interface NewAgent {
  name: string;
  kind: AgentKind;
  about?: string | undefined;
  groups?: string[] | undefined;
  maxJobs?: number | undefined;
}
