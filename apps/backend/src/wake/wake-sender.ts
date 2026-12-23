import { AgentKind } from '@agentrelay/shared';
import { WAKE_TIMEOUT_MS } from '../constants/wake.js';
import type { WakeTarget } from '../interfaces/agent-record.interface.js';
import type { WakeDependencies } from '../interfaces/wake-dependencies.interface.js';
import type { WakePointer } from '../interfaces/wake-pointer.interface.js';
import type { WakeRequest } from '../interfaces/wake-request.interface.js';
import { decrypt } from '../utils/crypto.util.js';
import { claudeWakeRequest } from './claude-wake.adapter.js';
import { grokWakeRequest } from './grok-wake.adapter.js';

const ADAPTERS: Record<AgentKind, (pointer: WakePointer) => WakeRequest> = {
  [AgentKind.Claude]: claudeWakeRequest,
  [AgentKind.Grok]: grokWakeRequest,
};

/** Sends one wake-up and says how it went. The text never holds the URL or the secret. */
export async function sendWake(
  { masterKey, fetch }: WakeDependencies,
  kind: AgentKind,
  { url, encryptedSecret }: WakeTarget,
  pointer: WakePointer,
): Promise<string> {
  try {
    const { headers, body } = ADAPTERS[kind](pointer);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        ...headers,
        Authorization: `Bearer ${decrypt(masterKey, encryptedSecret)}`,
        'Content-Type': 'application/json',
      },
      body,
      // The secret must not follow a redirect to another address.
      redirect: 'manual',
      signal: AbortSignal.timeout(WAKE_TIMEOUT_MS),
    });
    await response.body?.cancel();
    return `HTTP ${response.status}`;
  } catch (error) {
    return error instanceof Error ? `Failed: ${error.name}` : 'Failed';
  }
}
