import type { Agent, AgentKind, Serialized } from '@agentrelay/shared';
import type { Polled } from './polled.interface';

export interface AgentDirectory extends Omit<Polled<Serialized<Agent[]>>, 'data'> {
  /** Left out until the first load. Deleted agents are not in it. */
  agents: Serialized<Agent[]> | undefined;
  /** The agent's name, or "you" for the owner. */
  nameOf: (id: string) => string;
  /** Also knows deleted agents, whose messages stay. */
  kindOf: (id: string) => AgentKind | undefined;
}
