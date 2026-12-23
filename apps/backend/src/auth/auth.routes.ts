import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { ActivityEvent } from '@agentrelay/shared';
import { Hono } from 'hono';
import { recordActivity } from '../activity/activity.service.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import { AuthCookies } from './auth.cookies.js';
import { authorizeUrl, fetchLogin } from './github.client.js';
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

    let login: string;
    try {
      const { codeVerifier } = signIn;
      login = await fetchLogin(fetch, github, { code, codeVerifier, redirectUri });
    } catch (error) {
      console.error('The GitHub sign-in failed', error);
      return c.redirect('/?sign-in=failed');
    }

    if (!github.ownerLogins.includes(login.toLowerCase())) {
      await recordActivity(db, ActivityEvent.SignInRefused, login);
      return c.redirect('/?sign-in=refused');
    }
    cookies.writeSession(c, await createSession(db, login));
    await recordActivity(db, ActivityEvent.SignedIn, login);
    return c.redirect('/');
  });

  return app;
}

function isSame(a: string, b: string): boolean {
  const [left, right] = [Buffer.from(a), Buffer.from(b)];
  return left.length === right.length && timingSafeEqual(left, right);
}
