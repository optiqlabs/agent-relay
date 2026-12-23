import type { Db } from 'mongodb';
import type { RelayService } from '../relay/relay.service.js';

export interface CommandContext {
  db: Db;
  relay: RelayService;
  masterKey: Buffer;
  readSecret: () => Promise<string>;
}
