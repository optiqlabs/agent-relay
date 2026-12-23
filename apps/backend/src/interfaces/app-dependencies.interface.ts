import type { Db } from 'mongodb';
import type { RelayService } from '../relay/relay.service.js';
import type { AppConfig } from './config.interface.js';
import type { FileStore } from './file-store.interface.js';

export interface AppDependencies {
  db: Db;
  config: AppConfig;
  relay: RelayService;
  /** Left out until the owner sets up a bucket. */
  files?: FileStore;
  fetch: typeof fetch;
}
