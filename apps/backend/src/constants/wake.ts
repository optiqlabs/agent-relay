export const WAKE_TIMEOUT_MS = 15_000;
export const SWEEP_INTERVAL_MS = 60_000;
/** How long an agent has to acknowledge before the relay acts again. */
export const ACK_DEADLINE_MS = 15 * 60_000;
export const MAX_WAKE_ATTEMPTS = 2;
/** The sweep checks open threads that changed this recently. */
export const SWEEP_WINDOW_MS = 7 * 24 * 60 * 60_000;
/** An agent with a schedule may take this long to look for its work. */
export const SCHEDULED_DEADLINE_MS = 2 * 60 * 60_000;
