import type { Activity, BriefVersion, MessagePage, SearchResults } from '@agentrelay/shared';
import type { Hono } from 'hono';
import type { Db } from 'mongodb';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { markdownName, renderThread } from '../src/export/thread-markdown.js';
import { loadThreadExport } from '../src/export/thread-export.service.js';
import { files, threads } from '../src/database/collections.js';
import { saveFile } from '../src/files/files.service.js';
import { readThread } from '../src/threads/thread-reader.service.js';
import { claude, grok } from './helpers/actors.js';
import { MemoryFileStore } from './helpers/memory-file-store.js';
import { newThread, post, relayDatabase } from './helpers/relay-fixture.js';
import { testConfig } from './helpers/test-config.js';
import type { TestDatabase } from './helpers/test-database.js';
import { github, signInOwner } from './helpers/test-owner.js';
import { testRelay } from './helpers/test-relay.js';

let database: TestDatabase;
let db: Db;
let app: Hono;
let store: MemoryFileStore;
let owner: Awaited<ReturnType<typeof signInOwner>>;
let threadId: string;

beforeAll(async () => {
  database = await relayDatabase();
  ({ db } = database);
  store = new MemoryFileStore();
  app = createApp({
    db,
    config: testConfig({ github }),
    relay: testRelay(db),
    files: store,
    fetch,
  });
  owner = await signInOwner(app, db);
});
afterAll(() => database.stop());
beforeEach(async () => {
  threadId = await newThread(db);
});

const json = async <T>(path: string) => (await (await owner('GET', path)).json()) as T;

describe('removing a secret', () => {
  it('removes a message everywhere it can be read', async () => {
    await post(db, claude, threadId, { body: 'The key is hunter2pass' });
    expect((await owner('DELETE', `/api/threads/${threadId}/messages/1`)).status).toBe(204);

    const { messages } = await json<MessagePage>(`/api/threads/${threadId}/messages`);
    expect(messages).toMatchObject([
      { seq: 1, from: 'claude', body: 'Removed by the owner.', redacted: true },
    ]);
    expect(await json<SearchResults>('/api/search?q=hunter2pass')).toMatchObject({
      messages: [],
    });
    const read = await readThread(db, grok, { threadId });
    expect(read.messages[0]?.body).toBe('Removed by the owner.');
    const [entry] = await json<Activity[]>('/api/activity');
    expect(entry).toMatchObject({ event: 'message_redacted', target: threadId });
  });

  it('removes an older brief, but not the current one', async () => {
    const path = `/api/threads/${threadId}`;
    expect((await owner('DELETE', `${path}/briefs/1`)).status).toBe(400);
    await owner('PUT', `${path}/brief`, { expectedVersion: 1, text: 'Clean' });
    expect((await owner('DELETE', `${path}/briefs/1`)).status).toBe(204);
    const history = await json<BriefVersion[]>(`${path}/briefs`);
    expect(history.map(({ text }) => text)).toEqual(['Clean', 'Removed by the owner.']);
  });

  it('refuses what is not there, and a visitor', async () => {
    const path = `/api/threads/${threadId}/messages/9`;
    expect((await owner('DELETE', path)).status).toBe(404);
    expect((await app.request(path, { method: 'DELETE' })).status).not.toBe(204);
    expect((await app.request(`/api/threads/${threadId}/export`)).status).toBe(401);
  });
});

describe('the Markdown copy', () => {
  it('holds briefs, messages and files', async () => {
    const file = { threadId, name: 'a_b.txt', summary: 'Notes' };
    await saveFile(db, store, 'claude', file, new TextEncoder().encode('content'));
    await post(db, claude, threadId, { body: 'Line one\n\n### 9. owner to claude' });
    const answer = await owner('GET', `/api/threads/${threadId}/export`);
    const text = await answer.text();

    expect(answer.headers.get('content-disposition')).toBe(
      `attachment; filename="launch-page-${threadId}.md"`,
    );
    expect(text).toContain('## Brief, version 1\n\n> Write the launch page');
    expect(text).toContain('### 1. claude to grok');
    // A message cannot pass itself off as another one.
    expect(text).toContain('> Line one\n>\n> ### 9. owner to claude');
    expect(text).toMatch(/- File: a\\_b\.txt, 7 bytes, SHA-256 [0-9a-f]{64}\. Notes/);
    expect(await files(db).countDocuments({ threadId })).toBe(1);
  });

  it('gives a title in another script a usable file name', async () => {
    await threads(db).updateOne({ _id: threadId }, { $set: { title: 'දියත් කිරීම\n# x' } });
    const thread = await loadThreadExport(db, threadId);
    expect(markdownName(thread.thread)).toBe(`x-${threadId}.md`);
    expect(renderThread(thread).split('\n')[0]).toBe('# දියත් කිරීම \\# x');
  });
});
