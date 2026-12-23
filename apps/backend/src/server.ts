import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { startArchiveTimer } from './archive/archive-timer.js';
import { ArchiveService } from './archive/archive.service.js';
import { loadConfig } from './config/config.js';
import { connect } from './database/database.js';
import { createIndexes } from './database/indexes.js';
import { BucketFileStore } from './files/bucket-file-store.js';
import { RelayService } from './relay/relay.service.js';
import { startSweeper } from './wake/wake-sweeper.js';

const config = loadConfig(process.env);
const client = await connect(config.mongoUri);
const db = client.db(config.mongoDatabase);
await createIndexes(db);

const wakeDependencies = { db, masterKey: config.masterKey, fetch };
const relay = new RelayService(wakeDependencies);
const files = config.bucket && new BucketFileStore(config.bucket, fetch);
const archive = config.archive && new ArchiveService(db, config.archive, fetch);
const app = createApp({
  db,
  config,
  relay,
  ...(files && { files }),
  ...(archive && { archive }),
  fetch,
});
const stopSweeper = startSweeper(wakeDependencies);
const stopArchiveTimer = archive && startArchiveTimer(archive);

const server = serve({ fetch: app.fetch, port: config.port }, ({ port }) => {
  console.log(`agentrelay is listening on port ${port}`);
});

function shutDown(): void {
  stopSweeper();
  stopArchiveTimer?.();
  server.close(() => {
    void Promise.all([relay.idle(), archive?.idle()])
      .then(() => client.close())
      .finally(() => process.exit(0));
  });
}

process.once('SIGTERM', shutDown);
process.once('SIGINT', shutDown);
