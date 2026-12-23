import type { Db } from 'mongodb';
import type { RelayService } from '../relay/relay.service.js';
import type { AppConfig } from './config.interface.js';

export interface AppDependencies {
  db: Db;
  config: AppConfig;
  relay: RelayService;
  fetch: typeof fetch;
}
