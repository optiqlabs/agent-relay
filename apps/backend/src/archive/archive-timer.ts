import { ARCHIVE_CHECK_MS } from '../constants/archive.js';
import type { ArchiveService } from './archive.service.js';

/** Runs the archive when it is due, until the returned function is called. */
export function startArchiveTimer(archive: ArchiveService): () => void {
  const timer = setInterval(() => {
    archive.runIfDue().catch((error: unknown) => {
      console.error('The archive check failed', error);
    });
  }, ARCHIVE_CHECK_MS);
  return () => {
    clearInterval(timer);
  };
}
