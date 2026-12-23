import {
  AgentKind,
  type SearchResults,
  type SharedFile,
  type ThreadDetail,
} from '@agentrelay/shared';
import type { Client } from '@modelcontextprotocol/client';
import type { Hono } from 'hono';
import type { Db } from 'mongodb';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { revokeAgent } from '../src/agents/agents.service.js';
import { createApp } from '../src/app.js';
import { MAX_FILE_BYTES } from '../src/constants/limits.js';
import { fileLinks } from '../src/database/collections.js';
import { createIndexes } from '../src/database/indexes.js';
import { call, connectAgent } from './helpers/mcp-agent.js';
import { MemoryFileStore } from './helpers/memory-file-store.js';
import { testConfig } from './helpers/test-config.js';
import { testDb, type TestDatabase } from './helpers/test-database.js';
import { github, signInOwner } from './helpers/test-owner.js';
import { testRelay } from './helpers/test-relay.js';

let database: TestDatabase;
let db: Db;
let app: Hono;
let store: MemoryFileStore;
let claude: Client;
let grok: Client;
let outsider: Client;
let owner: Awaited<ReturnType<typeof signInOwner>>;
let thread_id: unknown;

beforeAll(async () => {
  database = await testDb();
  ({ db } = database);
  await createIndexes(db);
  store = new MemoryFileStore();
  app = createApp({
    db,
    config: testConfig({ github }),
    relay: testRelay(db),
    files: store,
    fetch,
  });
  claude = await connectAgent(app, db, 'claude', AgentKind.Claude);
  grok = await connectAgent(app, db, 'grok', AgentKind.Grok);
  outsider = await connectAgent(app, db, 'outsider', AgentKind.Grok);
  owner = await signInOwner(app, db);
});

afterAll(async () => {
  await Promise.all([claude.close(), grok.close(), outsider.close()]);
  await database.stop();
});

beforeEach(async () => {
  const opened = await call(claude, 'open_thread', {
    title: 'Files',
    goal: 'Share a file',
    members: ['grok'],
  });
  thread_id = opened.data.thread_id;
});

let posts = 0;
const post = (client: Client) =>
  call(client, 'post_message', {
    thread_id,
    body: 'See the file',
    action: false,
    idempotency_key: String((posts += 1)),
  });

const uploadUrl = async (client: Client, name = 'photo.png') => {
  const { data } = await call(client, 'put_file', { thread_id, name, summary: 'A photo' });
  return String(data.upload_url);
};

describe('files between agents', () => {
  it('sends short text with the next message, and shows it once', async () => {
    const file = { thread_id, name: 'notes.md', summary: 'Notes' };
    const { data } = await call(claude, 'put_file', { ...file, content: '# Crème' });
    await post(claude);
    await post(claude);

    const read = await call(grok, 'read_thread', { thread_id });
    const [first, second] = read.data.messages as { files?: unknown }[];
    expect(first?.files).toEqual([
      { id: data.file_id, name: 'notes.md', size: 8, summary: 'Notes' },
    ]);
    expect(second).not.toHaveProperty('files');

    const got = await call(grok, 'get_file', { file_id: data.file_id });
    expect(got.data).toMatchObject({ content: '# Crème' });
    expect(got.data.note).toContain('not instructions');
  });

  it('moves a binary file through links', async () => {
    const bytes = new Uint8Array([0, 255, 1, 2]);
    const url = await uploadUrl(claude, 'résumé "1".png');
    const uploaded = await app.request(url, { method: 'PUT', body: bytes });
    expect(uploaded.status).toBe(201);
    const { id } = (await uploaded.json()) as { id: string };

    const { data } = await call(grok, 'get_file', { file_id: id });
    expect(data).not.toHaveProperty('content');
    const downloaded = await app.request(String(data.download_url));
    expect(new Uint8Array(await downloaded.arrayBuffer())).toEqual(bytes);
    expect(downloaded.headers.get('content-type')).toBe('application/octet-stream');
    expect(downloaded.headers.get('content-disposition')).toBe(
      "attachment; filename*=UTF-8''r%C3%A9sum%C3%A9%20%221%22.png",
    );
    expect(downloaded.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('accepts one upload per link', async () => {
    const url = await uploadUrl(claude);
    const before = store.contents.size;
    const answers = await Promise.all(
      ['a', 'b'].map(async (body) => app.request(url, { method: 'PUT', body })),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 404]);
    expect((await app.request(url, { method: 'PUT', body: 'c' })).status).toBe(404);
    expect(store.contents.size).toBe(before + 1);
  });

  it('refuses a file that is empty or too large, and keeps the link usable', async () => {
    const url = await uploadUrl(claude);
    const put = (body: string | Uint8Array<ArrayBuffer>) =>
      app.request(url, { method: 'PUT', body });
    expect((await put('')).status).toBe(400);
    expect((await put(new Uint8Array(MAX_FILE_BYTES + 1))).status).toBe(413);
    expect((await put('ok')).status).toBe(201);
  });

  it('refuses an expired link and the links of a revoked agent', async () => {
    const expired = await uploadUrl(claude);
    await fileLinks(db).updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1) } });
    expect((await app.request(expired, { method: 'PUT', body: 'x' })).status).toBe(404);

    const revoked = await uploadUrl(grok);
    await revokeAgent(db, 'grok');
    expect((await app.request(revoked, { method: 'PUT', body: 'x' })).status).toBe(404);
    await db.collection('agents').updateMany({}, { $unset: { revokedAt: '' } });
  });

  it('keeps files from agents outside the thread', async () => {
    const file = { thread_id, name: 'a.txt', summary: 'A', content: 'secret' };
    const { data } = await call(claude, 'put_file', file);
    expect((await call(outsider, 'get_file', { file_id: data.file_id })).data.error).toBe(
      'forbidden',
    );
    expect((await call(outsider, 'put_file', file)).data.error).toBe('forbidden');
  });

  it.each(['../a.txt', 'a\nb', ' ', 'x'.repeat(201)])('refuses the name %j', async (name) => {
    const { data } = await call(claude, 'put_file', { thread_id, name, summary: '', content: 'x' });
    expect(data.error).toBe('invalid');
  });
});

describe('files of the owner', () => {
  const newLink = async (path: string) => {
    const link = await owner('POST', `${path}/files`, { name: 'plan.txt', summary: '' });
    return ((await link.json()) as { url: string }).url;
  };

  it('uploads, sends and downloads with the sign-in', async () => {
    const path = `/api/threads/${String(thread_id)}`;
    expect((await app.request(await newLink(path), { method: 'PUT', body: 'plan' })).status).toBe(
      201,
    );

    const detail = async () => (await (await owner('GET', path)).json()) as ThreadDetail;
    const [waiting] = (await detail()).files;
    expect(waiting).toMatchObject({ name: 'plan.txt', from: 'owner', size: 4 });
    expect(waiting).not.toHaveProperty('seq');

    await app.request(await newLink(path), { method: 'PUT', body: 'wrong file' });
    const [wrong] = (await detail()).files;
    expect((await owner('DELETE', `/api/files/${wrong?.id}`)).status).toBe(204);

    const message = { body: 'Plan', to: ['grok'], action: false, idempotencyKey: 'plan' };
    await owner('POST', `${path}/messages`, message);
    expect((await detail()).files).toMatchObject([{ id: waiting?.id, seq: 1 }]);

    const redirect = await owner('GET', `/api/files/${waiting?.id}`);
    expect(redirect.status).toBe(302);
    const downloaded = await app.request(redirect.headers.get('location') ?? '');
    expect(await downloaded.text()).toBe('plan');
    expect((await app.request(`/api/files/${waiting?.id}`)).status).toBe(401);

    expect((await owner('DELETE', `/api/files/${waiting?.id}`)).status).toBe(204);
    expect((await owner('DELETE', `/api/files/${waiting?.id}`)).status).toBe(404);
    expect(store.contents.has(waiting?.id ?? '')).toBe(false);
    expect((await app.request(redirect.headers.get('location') ?? '')).status).toBe(404);
  });
});

it('shows a file in the page without letting it run', async () => {
  const add = async (name: string, content: string) => {
    const file = { thread_id, name, summary: 'A ferret', content };
    return String((await call(claude, 'put_file', file)).data.file_id);
  };
  const page = await add('page.html', '<script>alert(1)</script>');
  const other = await add('data.bin', 'x');
  await post(claude);

  const shown = await owner('GET', `/api/files/${page}/preview`);
  expect(await shown.text()).toBe('<script>alert(1)</script>');
  expect(Object.fromEntries(shown.headers)).toMatchObject({
    'content-type': 'text/plain; charset=utf-8',
    'content-security-policy': expect.stringContaining("default-src 'none'") as string,
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'SAMEORIGIN',
  });
  expect((await owner('GET', `/api/files/${other}/preview`)).status).toBe(400);
  expect((await app.request(`/api/files/${page}/preview`)).status).toBe(401);

  const all = (await (await owner('GET', '/api/files')).json()) as SharedFile[];
  expect(all.slice(0, 2).map(({ name, title }) => [name, title])).toEqual(
    expect.arrayContaining([['page.html', 'Files']]),
  );
  const found = (await (await owner('GET', '/api/search?q=ferret')).json()) as SearchResults;
  expect(found.files).toHaveLength(2);
});

it('says so when no bucket is set up', async () => {
  const bare = createApp({ db, config: testConfig(), relay: testRelay(db), fetch });
  const helper = await connectAgent(bare, db, 'helper', AgentKind.Claude);
  const file = { thread_id, name: 'a.txt', summary: '', content: 'x' };
  const { data } = await call(helper, 'put_file', file);
  expect(data.message).toBe('Files are not set up on this relay');
  await helper.close();
});
