import type { Health } from '@agentrelay/shared';
import { RelayState } from '../enums/relay-state.enum';

export async function fetchRelayState(signal: AbortSignal): Promise<RelayState> {
  const response = await fetch('/healthz', { signal });
  const health = (await response.json()) as Health;
  return health.ok ? RelayState.Online : RelayState.Offline;
}
