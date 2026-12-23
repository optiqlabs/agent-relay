import { isScheduled, type Agent, type Serialized } from '@agentrelay/shared';

/** One line on whether an agent can be reached. */
export function agentState({ kind, revoked, wake }: Serialized<Agent>): string {
  if (revoked) return 'Revoked';
  if (isScheduled(kind)) return 'Looks for work on its own schedule';
  if (wake?.last && !wake.last.ok) return `Last wake-up failed: ${wake.last.text}`;
  return wake ? 'Webhook set' : 'No webhook yet, so it cannot be woken';
}

/** True when the owner has to do something before the agent works again. */
export function needsAttention({ revoked, wake }: Serialized<Agent>): boolean {
  return revoked || wake?.last?.ok === false;
}
