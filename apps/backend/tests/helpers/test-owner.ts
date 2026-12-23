import type { Hono } from 'hono';
import type { Db } from 'mongodb';
import { createSession } from '../../src/auth/sessions.service.js';
import type { GithubConfig } from '../../src/interfaces/github-config.interface.js';

export const PUBLIC_URL = 'https://relay.test';
export const github: GithubConfig = {
  clientId: 'client',
  clientSecret: 'client-secret',
  ownerLogins: ['octocat'],
};

type Send = (method: string, path: string, body?: unknown) => Promise<Response>;

/** Calls the API like the owner's signed-in browser. */
export async function signInOwner(app: Hono, db: Db, login = 'Octocat'): Promise<Send> {
  const token = await createSession(db, login);
  return async (method, path, body) =>
    app.request(path, {
      method,
      headers: {
        Cookie: `__Host-agentrelay_session=${token}`,
        Origin: PUBLIC_URL,
        'Content-Type': 'application/json',
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
}
