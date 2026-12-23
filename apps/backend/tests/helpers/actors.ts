import { ActorType } from '../../src/enums/actor-type.enum.js';
import type { AgentActor, OwnerActor } from '../../src/interfaces/actor.interface.js';

export const claude: AgentActor = { type: ActorType.Agent, id: 'claude' };
export const grok: AgentActor = { type: ActorType.Agent, id: 'grok' };
export const outsider: AgentActor = { type: ActorType.Agent, id: 'outsider' };
export const owner: OwnerActor = { type: ActorType.Owner };
