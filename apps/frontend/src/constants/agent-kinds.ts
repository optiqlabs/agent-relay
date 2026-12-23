import { AgentKind } from '@agentrelay/shared';

export const AGENT_KIND_LABELS: Record<AgentKind, string> = {
  [AgentKind.Claude]: 'Claude',
  [AgentKind.Grok]: 'Grok Bot',
  [AgentKind.Muse]: 'Muse',
};
