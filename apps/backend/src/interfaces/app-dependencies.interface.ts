import type { Db } from 'mongodb';
import type { AppConfig } from './config.interface.js';

export interface AppDependencies {
  db: Db;
  config: AppConfig;
}
