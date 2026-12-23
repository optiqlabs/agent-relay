import { AgentKind } from '@agentrelay/shared';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  authenticate,
  createAgent,
  listAgents,
  revokeAgent,
  rotateKey,
  updateAgent,
} from '../src/agents/agents.service.js';
import { removeWake, setWake, testWake } from '../src/agents/agent-wake.service.js';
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

  it.each([undefined, '', 'Bearer', 'Bearer arl_wrong', 'Basic abc'])(
    'refuses %j',
    async (header) => {
      expect(await authenticate(database.db, header)).toBeNull();
    },
  );

  it('refuses a revoked key, and an old key after rotation', async () => {
    const first = await createAgent(database.db, { name: 'rotated', kind: AgentKind.Grok });
    const second = await rotateKey(database.db, 'rotated');
    expect(await authenticate(database.db, `Bearer ${first.key}`)).toBeNull();
    expect(await authenticate(database.db, `Bearer ${second.key}`)).not.toBeNull();
    await revokeAgent(database.db, 'rotated');
    expect(await authenticate(database.db, `Bearer ${second.key}`)).toBeNull();
  });

  it('makes the ID from the name, and keeps it when the name changes', async () => {
    const { agentId } = await createAgent(database.db, {
      name: 'Claude, Website é',
      kind: AgentKind.Claude,
    });
    expect(agentId).toBe('claude-website-e');
    const profile = { name: 'Web', about: 'Builds pages', groups: ['Shop ', 'shop'], maxJobs: 2 };
    await updateAgent(database.db, agentId, profile);
    const agent = (await listAgents(database.db)).find(({ id }) => id === agentId);
    expect(agent).toMatchObject({ ...profile, groups: ['shop'] });
    await expect(
      updateAgent(database.db, agentId, { ...profile, maxJobs: 0 }),
    ).rejects.toMatchObject({ code: 'invalid' });
  });

  it.each(['owner', 'Claude', '', '日本', 'claude'])('refuses the name %j', async (name) => {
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

  it('keeps saved values that are left out, and never shows them', async () => {
    const url = 'https://example.com/a';
    const headers = [{ name: 'X-Team', value: 'blue' }];
    await setWake(database.db, masterKey, 'grok', { url, secret: 'one', headers });
    const moved = { url: 'https://example.com/b', headers: [{ name: 'X-Team' }] };
    await setWake(database.db, masterKey, 'grok', moved);

    const send = vi.fn<typeof fetch>(() => Promise.resolve(new Response('', { status: 202 })));
    const deps = { db: database.db, masterKey, fetch: send };
    expect(await testWake(deps, 'grok')).toMatchObject({ ok: true, text: 'HTTP 202' });
    expect(send.mock.calls[0]?.[0]).toBe('https://example.com/b');
    const init = send.mock.calls[0]?.[1];
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer one', 'X-Team': 'blue' });
    expect(JSON.parse(init?.body as string)).toMatchObject({ agent: 'grok', test: true });

    const listed = (await listAgents(database.db)).find(({ id }) => id === 'grok');
    expect(listed?.wake).toMatchObject({
      hasSecret: true,
      headers: ['X-Team'],
      last: { ok: true },
    });
    expect(JSON.stringify(listed)).not.toMatch(/blue|one"/);

    // The saved key must not reach another server.
    await expect(
      setWake(database.db, masterKey, 'grok', { url: 'https://other.test', headers: [] }),
    ).rejects.toMatchObject({ code: 'invalid' });
    await removeWake(database.db, 'grok');
    expect((await agents(database.db).findOne({ _id: 'grok' }))?.wake).toBeUndefined();
  });

  it.each([
    [{ name: 'Host', value: 'x' }],
    [{ name: 'Bad name', value: 'x' }],
    [{ name: 'X-A', value: 'a\r\nX-B: b' }],
    [{ name: 'X-New' }],
    [{ name: 'Authorization', value: 'Basic abc' }],
  ])('refuses the header %j', async (header) => {
    const change = { url: 'https://example.com', secret: 's', headers: [header] };
    await expect(setWake(database.db, masterKey, 'claude', change)).rejects.toMatchObject({
      code: 'invalid',
    });
  });

  it('sends an Authorization header of its own when there is no key', async () => {
    const headers = [{ name: 'Authorization', value: 'Basic abc' }];
    await setWake(database.db, masterKey, 'outsider', { url: 'https://example.com', headers });
    const send = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('no')));
    const result = await testWake({ db: database.db, masterKey, fetch: send }, 'outsider');
    expect(result).toMatchObject({ ok: false, text: 'Failed: TypeError' });
    expect(send.mock.calls[0]?.[1]?.headers).toMatchObject({ Authorization: 'Basic abc' });
  });

  it('refuses a URL without https', async () => {
    const target = { url: 'http://example.com', secret: 'x' };
    await expect(setWake(database.db, masterKey, 'claude', target)).rejects.toMatchObject({
      code: 'invalid',
    });
  });
});
