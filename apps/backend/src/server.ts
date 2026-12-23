import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { loadConfig } from './config/config.js';
import { connect } from './database/database.js';
import { createIndexes } from './database/indexes.js';

const config = loadConfig(process.env);
const client = await connect(config.mongoUri);
const db = client.db(config.mongoDatabase);
await createIndexes(db);
const app = createApp({ db, config });

const server = serve({ fetch: app.fetch, port: config.port }, ({ port }) => {
  console.log(`agentrelay is listening on port ${port}`);
});

function shutDown(): void {
  server.close(() => {
    void client.close().finally(() => process.exit(0));
  });
}

process.once('SIGTERM', shutDown);
process.once('SIGINT', shutDown);
