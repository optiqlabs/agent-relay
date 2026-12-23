import { OWNER_ID } from '../constants/owner.js';
import { ActorType } from '../enums/actor-type.enum.js';
import type { Actor } from '../interfaces/actor.interface.js';

export function actorId(actor: Actor): string {
  return actor.type === ActorType.Owner ? OWNER_ID : actor.id;
}
