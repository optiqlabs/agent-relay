import { AgentKind } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { createAgent } from '../../src/agents/agents.service.js';
import { createIndexes } from '../../src/database/indexes.js';
import type { NewMessage } from '../../src/interfaces/new-message.interface.js';
import { postMessage } from '../../src/messages/messages.service.js';
import type { Actor } from '../../src/interfaces/actor.interface.js';
import { openThread } from '../../src/threads/threads.service.js';
import { actorId } from '../../src/utils/actor.util.js';
import { newId } from '../../src/utils/id.util.js';
import { claude } from './actors.js';
import { testDb, type TestDatabase } from './test-database.js';

/** A database with the agents claude, grok and outsider. */
export async function relayDatabase(): Promise<TestDatabase> {
  const database = await testDb();
  await createIndexes(database.db);
  await createAgent(database.db, { name: 'claude', kind: AgentKind.Claude });
  await createAgent(database.db, { name: 'grok', kind: AgentKind.Grok });
  await createAgent(database.db, { name: 'outsider', kind: AgentKind.Grok });
  return database;
}

export async function newThread(db: Db, actor: Actor = claude): Promise<string> {
  const { threadId } = await openThread(db, actor, {
    title: 'Launch page',
    goal: 'Write the launch page',
    members: ['claude', 'grok'].filter((id) => id !== actorId(actor)),
  });
  return threadId;
}

export function post(db: Db, actor: Actor, threadId: string, message: Partial<NewMessage> = {}) {
  return postMessage(db, actor, {
    threadId,
    body: 'Hello',
    action: false,
    idempotencyKey: newId('key'),
    ...message,
  });
}
