import { ActivityEvent, type Session } from '@agentrelay/shared';
import { Hono } from 'hono';
import { recordActivity } from '../activity/activity.service.js';
import { AuthCookies } from '../auth/auth.cookies.js';
import { endSession, findSession } from '../auth/sessions.service.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';

/** Open to everyone, so that the app can tell whether to show the sign-in page. */
export function sessionRoutes({ db, config }: AppDependencies): Hono {
  const app = new Hono();
  const cookies = new AuthCookies(config.publicUrl);
  const owners = config.github?.ownerLogins ?? [];

  app.get('/', async (c) => {
    const login = await findSession(db, owners, cookies.readSession(c));
    return c.json<Session>({ login, canSignIn: config.github !== undefined });
  });

  app.delete('/', async (c) => {
    const token = cookies.readSession(c);
    const login = await findSession(db, owners, token);
    if (token && login) {
      await endSession(db, token);
      await recordActivity(db, ActivityEvent.SignedOut, login);
    }
    cookies.clearSession(c);
    return c.body(null, 204);
  });

  return app;
}
