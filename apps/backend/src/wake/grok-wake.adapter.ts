import type { WakePointer } from '../interfaces/wake-pointer.interface.js';
import type { WakeRequest } from '../interfaces/wake-request.interface.js';

/** Starts a Grok Bot routine: https://docs.grok.com/grok-bot/routine-triggers */
export function grokWakeRequest(pointer: WakePointer): WakeRequest {
  return { headers: {}, body: JSON.stringify(pointer) };
}
