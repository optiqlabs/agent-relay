import type { MiddlewareHandler } from 'hono';
import { AuthCookies } from '../auth/auth.cookies.js';
import { findSession } from '../auth/sessions.service.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import type { AppEnvironment } from '../interfaces/app-environment.interface.js';

const SAFE_METHODS = ['GET', 'HEAD'];

/** Refuses a change that a page on another site asks the owner's browser to make. */
export function requireSameOrigin(publicUrl: string): MiddlewareHandler {
  return async (c, next) => {
    if (!SAFE_METHODS.includes(c.req.method) && c.req.header('origin') !== publicUrl) {
      return c.json({ error: 'forbidden', message: `Open the app at ${publicUrl}` }, 403);
    }
    return next();
  };
}

export function requireOwner({
  db,
  config,
}: AppDependencies): MiddlewareHandler<AppEnvironment> {
  const cookies = new AuthCookies(config.publicUrl);
  return async (c, next) => {
    const owners = config.github?.ownerLogins ?? [];
    const login = await findSession(db, owners, cookies.readSession(c));
    if (!login) return c.json({ error: 'unauthorized', message: 'Sign in first' }, 401);
    c.set('login', login);
    return next();
  };
}
