import { text } from 'node:stream/consumers';
import { loadConfig } from '../config/config.js';
import { connect } from '../database/database.js';
import { createIndexes } from '../database/indexes.js';
import { RelayError } from '../errors/relay.error.js';
import { RelayService } from '../relay/relay.service.js';
import { runCommand } from './admin.commands.js';

/** Takes the secret from outside the command line, which shells keep in their history. */
async function readSecret(): Promise<string> {
  if (process.env.WAKE_SECRET) return process.env.WAKE_SECRET;
  if (process.stdin.isTTY) console.error('Paste the secret, press Enter, then Ctrl+D:');
  return (await text(process.stdin)).trim();
}

const config = loadConfig(process.env);
const client = await connect(config.mongoUri);

try {
  const db = client.db(config.mongoDatabase);
  await createIndexes(db);
  const relay = new RelayService({ db, masterKey: config.masterKey, fetch });
  const context = { db, relay, masterKey: config.masterKey, readSecret };
  console.log(await runCommand(context, process.argv.slice(2)));
  await relay.idle();
} catch (error) {
  const expected = error instanceof RelayError || error instanceof TypeError;
  console.error(expected ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.close();
}
