import type { Db } from 'mongodb';
import { owners, sessions } from '../database/collections.js';
import type { GithubAccount } from '../interfaces/github-account.interface.js';

/**
 * Checks an account against the list of owners. GitHub gives a released login to anyone who asks,
 * so the first sign-in ties the login to its account, and another account with it is refused.
 */
export async function isOwner(
  db: Db,
  ownerLogins: string[],
  { id, login }: GithubAccount,
): Promise<boolean> {
  const name = login.toLowerCase();
  if (!ownerLogins.includes(name)) return false;
  const owner = await owners(db).findOneAndUpdate(
    { _id: name },
    { $setOnInsert: { githubId: id } },
    { upsert: true, returnDocument: 'after' },
  );
  return owner?.githubId === id;
}

/** Lets another GitHub account take over the login, and signs out everyone who used it. */
export async function forgetOwner(db: Db, login: string): Promise<boolean> {
  const name = login.toLowerCase();
  const { deletedCount } = await owners(db).deleteOne({ _id: name });
  await sessions(db).deleteMany({ $expr: { $eq: [{ $toLower: '$login' }, name] } });
  return deletedCount === 1;
}
