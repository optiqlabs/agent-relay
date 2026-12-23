import type { WakePointer, WakeTest } from '../interfaces/wake-pointer.interface.js';
import type { WakeRequest } from '../interfaces/wake-request.interface.js';

/** Starts a Claude scheduled task: https://code.claude.com/docs/en/routines */
export function claudeWakeRequest(event: WakePointer | WakeTest): WakeRequest {
  return {
    headers: {
      'anthropic-beta': 'experimental-cc-routine-2026-04-01',
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ text: JSON.stringify(event) }),
  };
}
