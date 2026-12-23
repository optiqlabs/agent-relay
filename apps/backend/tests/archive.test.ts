import type { Db } from 'mongodb';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ArchiveService } from '../src/archive/archive.service.js';
import { archive } from '../src/database/collections.js';
import { redactMessage } from '../src/redaction/redaction.service.js';
import { claude, grok, owner } from './helpers/actors.js';
import { FakeGithub } from './helpers/fake-github.js';
import { newThread, post, relayDatabase } from './helpers/relay-fixture.js';
import type { TestDatabase } from './helpers/test-database.js';

let database: TestDatabase;
let db: Db;
let github: FakeGithub;
let service: ArchiveService;

beforeAll(async () => {
  database = await relayDatabase();
  ({ db } = database);
});
afterAll(() => database.stop());
afterEach(() => {
  vi.restoreAllMocks();
});
beforeEach(async () => {
  await Promise.all(['threads', 'archive'].map((name) => db.collection(name).deleteMany({})));
  github = new FakeGithub();
  service = new ArchiveService(db, { repository: 'octo/log', token: 'gh-token' }, github.fetch);
});

const threadFile = (threadId: string) =>
  Object.entries(github.files).find(([path]) => path.endsWith(`/launch-page-${threadId}.md`))?.[1];

describe('the archive', () => {
  it('starts an empty repository, then commits only what changed', async () => {
    const threadId = await newThread(db);
    await post(db, claude, threadId, { body: 'First' });
    await service.run();
    expect(threadFile(threadId)).toContain('> First');

    await service.run();
    expect(github.commits.map(({ message }) => message)).toEqual(['start', 'Archive 1 thread']);

    await post(db, grok, threadId, { body: 'Second' });
    await service.run();
    expect(threadFile(threadId)).toMatch(/> First[^]*> Second/);
    expect(github.commits).toHaveLength(3);
  });

  it('replaces its copy after a message was removed', async () => {
    const threadId = await newThread(db);
    const { seq } = await post(db, claude, threadId, { body: 'secret-value' });
    await service.run();
    // Later than the overlap, so that only the removal can cause a new commit.
    await db
      .collection('threads')
      .updateMany({}, { $set: { updatedAt: new Date(0), archivedAt: new Date() } });
    await redactMessage(db, threadId, seq);
    await service.run();
    expect(threadFile(threadId)).not.toContain('secret-value');
  });

  it('commits more threads than fit in one batch', async () => {
    for (let count = 0; count < 51; count += 1) await newThread(db, owner);
    await service.run();
    expect(Object.keys(github.files)).toHaveLength(52);
    expect(github.commits.map(({ message }) => message).slice(1)).toEqual([
      'Archive 50 threads',
      'Archive 1 thread',
    ]);
  });

  it('refuses a public repository', async () => {
    vi.spyOn(console, 'error').mockReturnValue();
    github.isPrivate = false;
    await newThread(db);
    await service.run();
    expect(github.commits).toEqual([]);
    expect((await service.status()).error).toContain('octo/log is public');
  });

  it('reports a failure, tries again after an hour, and then clears it', async () => {
    const log = vi.spyOn(console, 'error').mockReturnValue();
    const threadId = await newThread(db);
    github.failWith = 401;
    await service.runIfDue();
    expect((await service.status()).error).toContain('GitHub refused the token');
    expect(JSON.stringify(log.mock.calls)).not.toContain('gh-token');

    github.failWith = undefined;
    await service.runIfDue();
    expect(github.commits).toEqual([]);
    await service.runIfDue(new Date(Date.now() + 61 * 60_000));
    expect(threadFile(threadId)).toBeDefined();
    expect(await service.status()).toEqual({
      repository: 'octo/log',
      lastSuccessAt: expect.any(Date) as Date,
    });
    const next = (await archive(db).findOne())?.nextRunAt.getTime() ?? 0;
    expect(next).toBeGreaterThan(Date.now() + 23 * 60 * 60_000);
  });
});
