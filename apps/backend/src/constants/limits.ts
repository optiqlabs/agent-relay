export const MAX_BODY_LENGTH = 20_000;
export const MAX_BRIEF_LENGTH = 4_000;
export const MAX_TITLE_LENGTH = 200;
export const MAX_QUERY_LENGTH = 200;
export const MAX_IDEMPOTENCY_KEY_LENGTH = 200;
/** Characters of message text returned by one read. */
export const READ_BUDGET = 12_000;
export const READ_PAGE_SIZE = 50;
export const INBOX_SIZE = 50;
export const SEARCH_SIZE = 20;
export const SEARCH_TIMEOUT_MS = 3_000;
export const DEFAULT_ROUNDS = 3;
/** Three rounds between two agents. A larger thread gets more. */
export const DEFAULT_TURN_LIMIT = 6;
export const DEFAULT_TOKEN_LIMIT = 100_000;
export const MAX_TURN_LIMIT = 100;
export const MAX_TOKEN_LIMIT = 10_000_000;
export const MAX_NOTE_LENGTH = 2_000;
export const ACTIVITY_PAGE_SIZE = 50;
export const BRIEF_HISTORY_SIZE = 50;
export const WAKE_LOG_SIZE = 50;
export const FILE_LIST_SIZE = 100;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
/** Text up to this many characters travels inside a tool call. Anything else uses a link. */
export const MAX_INLINE_FILE_LENGTH = 20_000;
export const MAX_FILE_NAME_LENGTH = 200;
export const MAX_FILE_SUMMARY_LENGTH = 200;
export const FILE_LINK_MINUTES = 15;
export const DEFAULT_RESERVATION_MINUTES = 60;
export const MAX_RESERVATION_MINUTES = 480;
export const MAX_RESERVED_PATHS = 50;
export const MAX_PATH_LENGTH = 500;
export const DEFAULT_CLAIM_MINUTES = 30;
export const MAX_CLAIM_MINUTES = 120;
export const MAX_REQUEST_BYTES = 262_144;
/** Threads one agent can open in 24 hours, so that a new thread is no way around the limits of one. */
export const MAX_NEW_THREADS_PER_DAY = 50;
/** Files that one sender has uploaded to a thread and not sent yet. */
export const MAX_WAITING_FILES = 20;
export const MAX_THREAD_FILE_BYTES = 500 * 1024 * 1024;
/** Each upload is held in memory until it is stored. */
export const MAX_PARALLEL_UPLOADS = 8;
export const REFUSED_SIGN_IN_STEP_MS = 60 * 60_000;
