import { AgentKind, type WakeResult } from '@agentrelay/shared';
import { WAKE_TIMEOUT_MS } from '../constants/wake.js';
import type { WakeTarget } from '../interfaces/agent-record.interface.js';
import type { WakeDependencies } from '../interfaces/wake-dependencies.interface.js';
import type { WakePointer, WakeTest } from '../interfaces/wake-pointer.interface.js';
import type { WakeRequest } from '../interfaces/wake-request.interface.js';
import { decrypt } from '../utils/crypto.util.js';
import { claudeWakeRequest } from './claude-wake.adapter.js';
import { grokWakeRequest } from './grok-wake.adapter.js';

const ADAPTERS: Partial<Record<AgentKind, (event: WakePointer | WakeTest) => WakeRequest>> = {
  [AgentKind.Claude]: claudeWakeRequest,
  [AgentKind.Grok]: grokWakeRequest,
};

/** Sends one wake-up and says how it went. The text never holds the URL or the secret. */
export async function sendWake(
  { masterKey, fetch }: WakeDependencies,
  kind: AgentKind,
  target: WakeTarget,
  event: WakePointer | WakeTest,
): Promise<WakeResult> {
  const at = new Date();
  try {
    const adapter = ADAPTERS[kind];
    if (!adapter) throw new Error(`${kind} has no webhook`);
    const { headers, body } = adapter(event);
    const response = await fetch(target.url, {
      method: 'POST',
      headers: {
        ...headers,
        ...secretHeaders(masterKey, target),
        'Content-Type': 'application/json',
      },
      body,
      // The secret must not follow a redirect to another address.
      redirect: 'manual',
      signal: AbortSignal.timeout(WAKE_TIMEOUT_MS),
    });
    await response.body?.cancel();
    return { ok: response.ok, text: `HTTP ${response.status}`, at };
  } catch (error) {
    return { ok: false, text: error instanceof Error ? `Failed: ${error.name}` : 'Failed', at };
  }
}

function secretHeaders(
  masterKey: Buffer,
  { encryptedSecret, headers = [] }: WakeTarget,
): Record<string, string> {
  const extra = headers.map(({ name, encryptedValue }) => [
    name,
    decrypt(masterKey, encryptedValue),
  ]);
  return {
    ...(encryptedSecret && { Authorization: `Bearer ${decrypt(masterKey, encryptedSecret)}` }),
    ...(Object.fromEntries(extra) as Record<string, string>),
  };
}
