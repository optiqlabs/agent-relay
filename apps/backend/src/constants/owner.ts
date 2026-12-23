import { ActorType } from '../enums/actor-type.enum.js';
import type { OwnerActor } from '../interfaces/actor.interface.js';

/** The owner's name in messages. No agent can take it. */
export const OWNER_ID = 'owner';
export const OWNER: OwnerActor = { type: ActorType.Owner };
