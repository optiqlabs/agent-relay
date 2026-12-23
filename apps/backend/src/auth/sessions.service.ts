import { randomBytes } from 'node:crypto';
import type { Db } from 'mongodb';
import { SESSION_SECONDS } from '../constants/session.js';
import { sessions } from '../database/collections.js';
import { hashKey } from '../utils/crypto.util.js';

/** Returns the token for the cookie. Only its hash is stored. */
export async function createSession(db: Db, login: string): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000);
  await sessions(db).insertOne({ _id: hashKey(token), login, expiresAt });
  return token;
}

/** Checks the list of owners every time, so removing an account signs it out. */
export async function findSession(
  db: Db,
  ownerLogins: string[],
  token?: string,
): Promise<string | null> {
  if (!token) return null;
  const session = await sessions(db).findOne({
    _id: hashKey(token),
    expiresAt: { $gt: new Date() },
  });
  return session && ownerLogins.includes(session.login.toLowerCase()) ? session.login : null;
}

export async function endSession(db: Db, token: string): Promise<void> {
  await sessions(db).deleteOne({ _id: hashKey(token) });
}
