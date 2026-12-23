import type { Agent, Serialized } from '@agentrelay/shared';
import type { Polled } from './polled.interface';

export interface AgentDirectory extends Omit<Polled<Serialized<Agent[]>>, 'data'> {
  /** Left out until the first load. */
  agents: Serialized<Agent[]> | undefined;
  /** The agent's name, or "you" for the owner. */
  nameOf: (id: string) => string;
}
