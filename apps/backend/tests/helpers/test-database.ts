import { randomUUID } from 'node:crypto';
import type { Db } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connect } from '../../src/database/database.js';

export interface TestDatabase {
  db: Db;
  stop: () => Promise<void>;
}

/** Uses MONGODB_URI when it is set, otherwise starts MongoDB in memory. */
export async function testDb(): Promise<TestDatabase> {
  const memoryServer = process.env.MONGODB_URI ? undefined : await MongoMemoryServer.create();
  const client = await connect(process.env.MONGODB_URI ?? memoryServer?.getUri() ?? '');
  const db = client.db(`agentrelay-test-${randomUUID()}`);

  return {
    db,
    stop: async () => {
      await db.dropDatabase();
      await client.close();
      await memoryServer?.stop();
    },
  };
}
