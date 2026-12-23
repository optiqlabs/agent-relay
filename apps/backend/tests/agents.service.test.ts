import { AgentKind } from '@agentrelay/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  authenticate,
  createAgent,
  revokeAgent,
  rotateKey,
  setWake,
} from '../src/agents/agents.service.js';
import { agents } from '../src/database/collections.js';
import { decrypt } from '../src/utils/crypto.util.js';
import { relayDatabase } from './helpers/relay-fixture.js';
import type { TestDatabase } from './helpers/test-database.js';

const masterKey = Buffer.alloc(32, 7);
let database: TestDatabase;

beforeAll(async () => {
  database = await relayDatabase();
});
afterAll(() => database.stop());

describe('agent keys', () => {
  it('signs in with the key and never stores it', async () => {
    const { key } = await createAgent(database.db, { name: 'keyed', kind: AgentKind.Claude });
    expect(key).toMatch(/^arl_/);
    expect((await authenticate(database.db, `Bearer ${key}`))?._id).toBe('keyed');
    const stored = await agents(database.db).findOne({ _id: 'keyed' });
    expect(JSON.stringify(stored)).not.toContain(key);
  });

  it.each([undefined, '', 'Bearer', 'Bearer arl_wrong', 'Basic abc'])('refuses %j', async (header) => {
    expect(await authenticate(database.db, header)).toBeNull();
  });

  it('refuses a revoked key, and an old key after rotation', async () => {
    const first = await createAgent(database.db, { name: 'rotated', kind: AgentKind.Grok });
    const second = await rotateKey(database.db, 'rotated');
    expect(await authenticate(database.db, `Bearer ${first.key}`)).toBeNull();
    expect(await authenticate(database.db, `Bearer ${second.key}`)).not.toBeNull();
    await revokeAgent(database.db, 'rotated');
    expect(await authenticate(database.db, `Bearer ${second.key}`)).toBeNull();
  });

  it.each(['owner', 'Claude', '', 'a b', 'claude'])('refuses the name %j', async (name) => {
    await expect(createAgent(database.db, { name, kind: AgentKind.Claude })).rejects.toMatchObject({
      code: 'invalid',
    });
  });
});

describe('setWake', () => {
  it('stores the secret encrypted', async () => {
    const target = { url: 'https://example.com/fire', secret: 'top-secret' };
    await setWake(database.db, masterKey, 'claude', target);
    const wake = (await agents(database.db).findOne({ _id: 'claude' }))?.wake;
    expect(wake?.encryptedSecret).not.toContain('top-secret');
    expect(decrypt(masterKey, wake?.encryptedSecret ?? '')).toBe('top-secret');
  });

  it('refuses a URL without https', async () => {
    const target = { url: 'http://example.com', secret: 'x' };
    await expect(setWake(database.db, masterKey, 'claude', target)).rejects.toMatchObject({
      code: 'invalid',
    });
  });
});
