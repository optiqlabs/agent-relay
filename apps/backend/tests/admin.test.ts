import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { authenticate } from '../src/agents/agents.service.js';
import { runCommand } from '../src/cli/admin.commands.js';
import { createIndexes } from '../src/database/indexes.js';
import { testConfig } from './helpers/test-config.js';
import { testDb, type TestDatabase } from './helpers/test-database.js';
import { testRelay } from './helpers/test-relay.js';

const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(new Response('{}')));
let database: TestDatabase;

beforeAll(async () => {
  database = await testDb();
  await createIndexes(database.db);
});
afterAll(() => database.stop());

async function admin(...argv: string[]): Promise<string> {
  const relay = testRelay(database.db, fetchMock);
  const { masterKey } = testConfig();
  const readSecret = () => Promise.resolve('wake-secret');
  const output = await runCommand({ db: database.db, relay, masterKey, readSecret }, argv);
  await relay.idle();
  return output;
}

describe('owner commands', () => {
  it('sets up an agent, starts a job and shows it', async () => {
    const added = await admin('add-agent', 'claude', '--kind', 'claude');
    const key = /arl_\S+/.exec(added)?.[0];
    expect(await authenticate(database.db, `Bearer ${key}`)).not.toBeNull();
    await admin('set-wake', 'claude', '--url', 'https://claude.test/fire');
    expect(await admin('list-agents')).toBe('claude  claude  can be woken');

    const opened = await admin('new-thread', 'Job', '--goal', 'Do it', '--member', 'claude');
    const threadId = /thr_\S+/.exec(opened)?.[0] ?? '';
    expect(await admin('post', threadId, 'Start\u001b[2J now')).toBe('Sent as message 1.');
    expect(fetchMock).toHaveBeenCalledOnce();

    expect(await admin('list-threads')).toBe(`${threadId}  open  Job`);
    const shown = await admin('show', threadId);
    expect(shown).toContain('Brief, version 1:\nDo it');
    expect(shown).toContain('Start[2J now');
    expect(shown).toContain('claude for #1: outstanding, 1 sent, last result: HTTP 200');
    expect(await admin('continue', threadId)).toBe(`${threadId} is open again.`);
  });

  it.each([
    [['add-agent', 'x', '--kind', 'other'], '--kind must be'],
    [['revoke'], '<name> is missing'],
    [['constructor'], 'Unknown command'],
  ])('refuses %j', async (argv, message) => {
    await expect(admin(...argv)).rejects.toThrow(message);
  });

  it('prints the commands without arguments', async () => {
    expect(await admin()).toContain('add-agent');
  });
});
