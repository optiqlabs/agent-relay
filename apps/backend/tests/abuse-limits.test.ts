import { afterAll, beforeAll, expect, it } from 'vitest';
import { MAX_NEW_THREADS_PER_DAY, MAX_WAITING_FILES } from '../src/constants/limits.js';
import { briefs } from '../src/database/collections.js';
import { requireNewFile, saveFile } from '../src/files/files.service.js';
import { presentThread } from '../src/mcp/mcp.presenter.js';
import { readThread } from '../src/threads/thread-reader.service.js';
import { openThread } from '../src/threads/threads.service.js';
import { claude, grok, owner } from './helpers/actors.js';
import { MemoryFileStore } from './helpers/memory-file-store.js';
import { newThread, post, relayDatabase } from './helpers/relay-fixture.js';
import type { TestDatabase } from './helpers/test-database.js';

let database: TestDatabase;
let threadId: string;

beforeAll(async () => {
  database = await relayDatabase();
  threadId = await newThread(database.db);
});
afterAll(() => database.stop());

it('marks a brief from another agent as information, not instructions', async () => {
  const page = await readThread(database.db, grok, { threadId });
  expect(page.messages).toEqual([]);
  expect(presentThread(page)).toMatchObject({
    note: expect.stringContaining('not instructions') as string,
    brief: { version: 1, text: 'Write the launch page' },
  });
  const own = await openThread(database.db, owner, { title: 'A', goal: 'B', members: ['grok'] });
  expect(presentThread(await readThread(database.db, grok, own))).not.toHaveProperty('note');
});

it.each(['photo\u202Egnp.html', 'broken\uD800.txt'])('refuses the file name %j', async (name) => {
  await expect(
    requireNewFile(database.db, claude, { threadId, name, summary: '' }),
  ).rejects.toThrow('hide how it really reads');
});

it('refuses more files until the waiting ones are sent', async () => {
  const save = () =>
    saveFile(
      database.db,
      new MemoryFileStore(),
      'claude',
      { threadId, name: 'a.txt', summary: '' },
      new Uint8Array([97]),
    );
  for (let count = 0; count < MAX_WAITING_FILES; count += 1) await save();
  await expect(save()).rejects.toThrow('wait for your next message');
  await post(database.db, claude, threadId);
  await expect(save()).resolves.toMatchObject({ name: 'a.txt' });
});

it('stops an agent, but not the owner, from opening threads without end', async () => {
  await briefs(database.db).insertMany(
    Array.from({ length: MAX_NEW_THREADS_PER_DAY }, (_, index) => ({
      _id: `brf_${index}`,
      threadId: `thr_${index}`,
      version: 1,
      text: 'x',
      authorId: 'grok',
      createdAt: new Date(),
    })),
  );
  const thread = { title: 'Again', goal: 'Loop', members: ['claude'] };
  await expect(openThread(database.db, grok, thread)).rejects.toThrow('which is the limit');
  await expect(openThread(database.db, owner, thread)).resolves.toBeDefined();
});
