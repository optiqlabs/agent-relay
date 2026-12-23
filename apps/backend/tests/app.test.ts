import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Hono } from 'hono';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { testConfig } from './helpers/test-config.js';
import { testRelay } from './helpers/test-relay.js';
import { testDb, type TestDatabase } from './helpers/test-database.js';

let database: TestDatabase;
let frontendDir: string;
let app: Hono;

beforeAll(async () => {
  database = await testDb();
  frontendDir = await mkdtemp(join(tmpdir(), 'agentrelay-frontend-'));
  await mkdir(join(frontendDir, 'assets'));
  await writeFile(join(frontendDir, 'index.html'), '<title>agentrelay</title>');
  await writeFile(join(frontendDir, 'assets', 'app.js'), 'export {};');
  app = createApp({
    db: database.db,
    config: testConfig({ frontendDir }),
    relay: testRelay(database.db),
    fetch,
  });
});

afterAll(async () => {
  await database.stop();
  await rm(frontendDir, { recursive: true });
});

describe('health check', () => {
  it('returns ok while the database answers', async () => {
    const response = await app.request('/healthz');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });
});

describe('frontend', () => {
  it.each(['/', '/threads/some-thread'])('serves the page at %s', async (path) => {
    const response = await app.request(path);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('<title>agentrelay</title>');
  });

  it('caches built assets and returns 404 for a missing one', async () => {
    const found = await app.request('/assets/app.js');
    expect(found.headers.get('cache-control')).toContain('immutable');
    expect((await app.request('/assets/old.js')).status).toBe(404);
  });

  it('answers an unknown API path with JSON, not the page', async () => {
    const response = await app.request('/api/unknown');
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: 'unauthorized' });
  });
});
