import { AgentKind } from '@agentrelay/shared';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { setWake } from '../src/agents/agent-wake.service.js';
import { createAgent } from '../src/agents/agents.service.js';
import { deliveries } from '../src/database/collections.js';
import { ActorType } from '../src/enums/actor-type.enum.js';
import type { AgentActor } from '../src/interfaces/actor.interface.js';
import { RelayService } from '../src/relay/relay.service.js';
import { readThread } from '../src/threads/thread-reader.service.js';
import { listInbox, openThread } from '../src/threads/threads.service.js';
import { sweep } from '../src/wake/wake-sweeper.js';
import { owner } from './helpers/actors.js';
import { relayDatabase } from './helpers/relay-fixture.js';
import type { TestDatabase } from './helpers/test-database.js';
import { wakeDependencies } from './helpers/test-relay.js';

const MINUTE = 60_000;
const muse: AgentActor = { type: ActorType.Agent, id: 'muse' };
const fetchMock = vi.fn<typeof fetch>();
let database: TestDatabase;
let relay: RelayService;
let threadId: string;

beforeAll(async () => {
  database = await relayDatabase();
  relay = new RelayService(wakeDependencies(database.db, fetchMock));
  await createAgent(database.db, { name: 'muse', kind: AgentKind.Muse });
  ({ threadId } = await openThread(database.db, owner, {
    title: 'Post',
    goal: 'Plan a post',
    members: ['muse', 'claude'],
  }));
});
afterAll(() => database.stop());

async function send(action: boolean) {
  const key = String(Math.random());
  await relay.post(owner, { threadId, body: 'Go', to: ['muse'], action, idempotencyKey: key });
  await relay.idle();
}

const turns = async () => (await listInbox(database.db, muse)).map(({ yourTurn }) => yourTurn);

it('sees its turn in the inbox, without a request to anywhere', async () => {
  await send(false);
  expect(await turns()).toEqual([undefined]);
  await send(true);
  expect(await turns()).toEqual([true]);
  expect(fetchMock).not.toHaveBeenCalled();
});

it('gets two hours before it counts as silent', async () => {
  const deps = wakeDependencies(database.db, fetchMock);
  const status = async () => (await deliveries(database.db).findOne({ agentId: 'muse' }))?.status;
  await sweep(deps, new Date(Date.now() + 60 * MINUTE));
  await sweep(deps, new Date(Date.now() + 90 * MINUTE));
  expect(await status()).toBe('outstanding');
  await sweep(deps, new Date(Date.now() + 121 * MINUTE));
  await sweep(deps, new Date(Date.now() + 140 * MINUTE));
  expect(await status()).toBe('flagged');
  expect(await turns()).toEqual([true]);
});

it('has no turn left after it handled the message', async () => {
  await readThread(database.db, muse, { threadId });
  await relay.ack(muse, { threadId, upTo: 2 });
  await relay.idle();
  expect(await turns()).toEqual([undefined]);
});

it('has no webhook', async () => {
  const { db, masterKey } = wakeDependencies(database.db, fetchMock);
  await expect(setWake(db, masterKey, 'muse', { url: 'https://muse.test' })).rejects.toThrow(
    'own schedule',
  );
});
