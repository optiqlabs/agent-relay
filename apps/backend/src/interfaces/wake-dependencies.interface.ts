import type { Db } from 'mongodb';

export interface WakeDependencies {
  db: Db;
  /** Decrypts the agents' wake secrets. */
  masterKey: Buffer;
  fetch: typeof fetch;
}
