import type { WakePointer, WakeTest } from '../interfaces/wake-pointer.interface.js';
import type { WakeRequest } from '../interfaces/wake-request.interface.js';

/** Starts a Grok Bot routine: https://docs.grok.com/grok-bot/routine-triggers */
export function grokWakeRequest(event: WakePointer | WakeTest): WakeRequest {
  return { headers: {}, body: JSON.stringify(event) };
}
