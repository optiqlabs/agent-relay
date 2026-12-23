import type { ActorType } from '../enums/actor-type.enum.js';

export interface AgentActor {
  type: ActorType.Agent;
  id: string;
}

export interface OwnerActor {
  type: ActorType.Owner;
}

/** Who is making a request. It always comes from the sign-in, never from a request field. */
export type Actor = AgentActor | OwnerActor;
