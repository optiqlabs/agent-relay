import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { ActivityEvent } from '@agentrelay/shared';
import { Hono } from 'hono';
import type { Db } from 'mongodb';
import { hasActivity, recordActivity } from '../activity/activity.service.js';
import { REFUSED_SIGN_IN_STEP_MS } from '../constants/limits.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import type { GithubAccount } from '../interfaces/github-account.interface.js';
import { AuthCookies } from './auth.cookies.js';
import { authorizeUrl, fetchAccount } from './github.client.js';
import { isOwner } from './owners.service.js';
import { createSession } from './sessions.service.js';

const randomToken = () => randomBytes(32).toString('base64url');

/** GitHub sign-in. It always ends on the web app, which explains a failure from `sign-in`. */
export function authRoutes({ db, config, fetch }: AppDependencies): Hono {
  const app = new Hono();
  const { github, publicUrl } = config;
  const cookies = new AuthCookies(publicUrl);
  const redirectUri = `${publicUrl}/auth/github/callback`;

  app.get('/github', (c) => {
    if (!github) return c.redirect('/?sign-in=unavailable');
    const state = randomToken();
    const codeVerifier = randomToken();
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
    cookies.writeSignIn(c, state, codeVerifier);
    return c.redirect(
      authorizeUrl({ clientId: github.clientId, redirectUri, state, codeChallenge }),
    );
  });

  app.get('/github/callback', async (c) => {
    const signIn = cookies.takeSignIn(c);
    const { code, state } = c.req.query();
    if (!github || !signIn || !code || !state || !isSame(state, signIn.state)) {
      return c.redirect('/?sign-in=failed');
    }

    let account: GithubAccount;
    try {
      const { codeVerifier } = signIn;
      account = await fetchAccount(fetch, github, { code, codeVerifier, redirectUri });
    } catch (error) {
      console.error('The GitHub sign-in failed', error);
      return c.redirect('/?sign-in=failed');
    }

    const { login } = account;
    if (!(await isOwner(db, github.ownerLogins, account))) {
      await recordRefusal(db, login);
      return c.redirect('/?sign-in=refused');
    }
    cookies.writeSession(c, await createSession(db, login));
    await recordActivity(db, ActivityEvent.SignedIn, login);
    return c.redirect('/');
  });

  return app;
}

/** Notes a refused account once an hour, so that a stranger cannot fill the activity. */
async function recordRefusal(db: Db, login: string): Promise<void> {
  const since = new Date(Date.now() - REFUSED_SIGN_IN_STEP_MS);
  const isKnown = await hasActivity(db, ActivityEvent.SignInRefused, login, since);
  if (!isKnown) await recordActivity(db, ActivityEvent.SignInRefused, login);
}

function isSame(a: string, b: string): boolean {
  const [left, right] = [Buffer.from(a), Buffer.from(b)];
  return left.length === right.length && timingSafeEqual(left, right);
}
