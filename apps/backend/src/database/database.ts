import { MongoClient } from 'mongodb';

/** Connects and fails fast when the database cannot be reached. */
export async function connect(uri: string): Promise<MongoClient> {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
  await client.connect();
  return client;
}
