import { randomUUID } from 'node:crypto';
import type { Db } from 'mongodb';
import { inject } from 'vitest';
import { connect } from '../../src/database/database.js';

export interface TestDatabase {
  db: Db;
  stop: () => Promise<void>;
}

/** An empty database of its own on the shared MongoDB. */
export async function testDb(): Promise<TestDatabase> {
  const client = await connect(inject('mongoUri'));
  const db = client.db(`agentrelay-test-${randomUUID()}`);

  return {
    db,
    stop: async () => {
      await db.dropDatabase();
      await client.close();
    },
  };
}
