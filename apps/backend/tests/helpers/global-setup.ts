import { MongoMemoryServer } from 'mongodb-memory-server';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    mongoUri: string;
  }
}

/** Every test file shares one MongoDB: the one in MONGODB_URI, or one in memory. */
export default async function setUp(project: TestProject): Promise<() => Promise<void>> {
  const memoryServer = process.env.MONGODB_URI ? undefined : await MongoMemoryServer.create();
  project.provide('mongoUri', process.env.MONGODB_URI ?? memoryServer?.getUri() ?? '');
  return async () => {
    await memoryServer?.stop();
  };
}
