import { AgentKind } from '../enums/agent-kind.enum.js';

/** Apps that cannot be started from outside. Their agents look for work on a schedule instead. */
export const SCHEDULED_KINDS: AgentKind[] = [AgentKind.Muse];

export function isScheduled(kind: AgentKind): boolean {
  return SCHEDULED_KINDS.includes(kind);
}
