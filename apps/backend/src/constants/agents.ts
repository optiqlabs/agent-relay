/** Agents start here, so that a first Claude and a first Grok can reach each other. */
export const DEFAULT_GROUP = 'general';
export const MAX_GROUPS = 10;
export const MAX_GROUP_LENGTH = 32;
export const MAX_AGENT_ID_LENGTH = 32;
export const MAX_AGENT_NAME_LENGTH = 40;
export const MAX_ABOUT_LENGTH = 200;
/** One at a time, so that two runs of one agent never work on the same files. */
export const DEFAULT_MAX_JOBS = 1;
export const MAX_MAX_JOBS = 20;
export const MAX_WAKE_HEADERS = 10;
export const MAX_WAKE_HEADER_LENGTH = 4_000;
/** Set by the HTTP client or the relay. */
export const RESERVED_WAKE_HEADERS = [
  'connection',
  'content-length',
  'content-type',
  'expect',
  'host',
  'keep-alive',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
];
/** How often a busy agent's last contact is saved. */
export const LAST_SEEN_STEP_MS = 30_000;
