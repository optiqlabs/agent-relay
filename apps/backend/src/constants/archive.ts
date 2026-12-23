export const ARCHIVE_INTERVAL_MS = 24 * 60 * 60_000;
export const ARCHIVE_RETRY_MS = 60 * 60_000;
export const ARCHIVE_CHECK_MS = 60_000;
/** Threads in one commit. */
export const ARCHIVE_BATCH_SIZE = 50;
/** A change this shortly before a run is archived again, in case the run saw only half of it. */
export const ARCHIVE_OVERLAP_MS = 60_000;
