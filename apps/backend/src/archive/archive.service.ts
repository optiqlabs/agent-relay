import type { ArchiveStatus } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import {
  ARCHIVE_BATCH_SIZE,
  ARCHIVE_INTERVAL_MS,
  ARCHIVE_OVERLAP_MS,
  ARCHIVE_RETRY_MS,
} from '../constants/archive.js';
import { archive, threads } from '../database/collections.js';
import { ArchiveError } from '../errors/archive.error.js';
import { loadThreadExport } from '../export/thread-export.service.js';
import { markdownName, renderThread } from '../export/thread-markdown.js';
import type { ArchiveConfig } from '../interfaces/archive-config.interface.js';
import type { ArchiveFile } from '../interfaces/archive-file.interface.js';
import { GithubRepository } from './github-repository.js';

/** Copies changed threads to a private GitHub repository as Markdown. */
export class ArchiveService {
  private readonly repository: GithubRepository;
  private running: Promise<void> | undefined;

  constructor(
    private readonly db: Db,
    private readonly config: ArchiveConfig,
    send: typeof fetch,
  ) {
    this.repository = new GithubRepository(config, send);
  }

  async status(): Promise<ArchiveStatus> {
    const record = await archive(this.db).findOne({ _id: 'archive' });
    return {
      repository: this.config.repository,
      ...(record?.lastSuccessAt && { lastSuccessAt: record.lastSuccessAt }),
      ...(record?.error && { error: record.error }),
    };
  }

  async runIfDue(now = new Date()): Promise<void> {
    const record = await archive(this.db).findOne({ _id: 'archive' });
    if (!record || record.nextRunAt <= now) await this.run();
  }

  /** Archives now. A call during a run waits for that run. The result is in the status. */
  run(): Promise<void> {
    this.running ??= this.attempt().finally(() => {
      this.running = undefined;
    });
    return this.running;
  }

  /** Resolves when no run is going on. */
  async idle(): Promise<void> {
    await this.running?.catch(() => undefined);
  }

  private async attempt(): Promise<void> {
    try {
      await this.archiveChanges();
      const now = Date.now();
      await archive(this.db).updateOne(
        { _id: 'archive' },
        {
          $set: { lastSuccessAt: new Date(now), nextRunAt: new Date(now + ARCHIVE_INTERVAL_MS) },
          $unset: { error: '' },
        },
        { upsert: true },
      );
    } catch (error) {
      console.error('The archive failed', error);
      const reason =
        error instanceof ArchiveError
          ? error.message
          : 'GitHub could not be reached, or gave an unexpected answer';
      await archive(this.db).updateOne(
        { _id: 'archive' },
        { $set: { error: reason, nextRunAt: new Date(Date.now() + ARCHIVE_RETRY_MS) } },
        { upsert: true },
      );
    }
  }

  private async archiveChanges(): Promise<void> {
    const branch = await this.repository.open();
    const archivedAt = new Date(Date.now() - ARCHIVE_OVERLAP_MS);
    const changed = await this.changedThreads();

    for (let start = 0; start < changed.length; start += ARCHIVE_BATCH_SIZE) {
      const batch = changed.slice(start, start + ARCHIVE_BATCH_SIZE);
      const files = await Promise.all(batch.map((threadId) => this.render(threadId)));
      const count = batch.length === 1 ? '1 thread' : `${batch.length} threads`;
      await this.repository.commit(branch, `Archive ${count}`, files);
      await threads(this.db).updateMany({ _id: { $in: batch } }, { $set: { archivedAt } });
    }
  }

  private changedThreads(): Promise<string[]> {
    return threads(this.db).distinct('_id', {
      $or: [
        { archivedAt: { $exists: false } },
        { $expr: { $gt: ['$updatedAt', '$archivedAt'] } },
        { $expr: { $gt: ['$redactedAt', '$archivedAt'] } },
      ],
    });
  }

  private async render(threadId: string): Promise<ArchiveFile> {
    const thread = await loadThreadExport(this.db, threadId);
    const month = thread.thread.createdAt.toISOString().slice(0, 7);
    return {
      path: `threads/${month}/${markdownName(thread.thread)}`,
      content: renderThread(thread),
    };
  }
}
