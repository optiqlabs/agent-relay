import type { WakeResult } from './wake-result.interface.js';

/** How an agent is woken, without anything secret. */
export interface WakeSettings {
  url: string;
  /** True when a key is saved, which goes out as a Bearer token. */
  hasSecret: boolean;
  /** The names of the extra headers. Their values are never shown. */
  headers: string[];
  last?: WakeResult;
}
