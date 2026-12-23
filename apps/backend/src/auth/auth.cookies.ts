import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { CookieOptions } from 'hono/utils/cookie';
import { SESSION_SECONDS, SIGN_IN_SECONDS } from '../constants/session.js';

const SESSION = 'agentrelay_session';
const SIGN_IN = 'agentrelay_sign_in';

/** The cookies of the owner's browser. Scripts cannot read them, and other sites cannot send them. */
export class AuthCookies {
  private readonly options: CookieOptions;

  constructor(publicUrl: string) {
    const secure = publicUrl.startsWith('https://');
    this.options = {
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
      secure,
      // The browser then refuses this cookie from any other host or without HTTPS.
      ...(secure && { prefix: 'host' as const }),
    };
  }

  readSession(c: Context): string | undefined {
    return getCookie(c, SESSION, this.options.prefix);
  }

  writeSession(c: Context, token: string): void {
    setCookie(c, SESSION, token, { ...this.options, maxAge: SESSION_SECONDS });
  }

  clearSession(c: Context): void {
    deleteCookie(c, SESSION, this.options);
  }

  /** Remembers what this browser needs to finish a sign-in. */
  writeSignIn(c: Context, state: string, codeVerifier: string): void {
    const value = `${state}.${codeVerifier}`;
    setCookie(c, SIGN_IN, value, { ...this.options, maxAge: SIGN_IN_SECONDS });
  }

  takeSignIn(c: Context): { state: string; codeVerifier: string } | null {
    const [state, codeVerifier] = (getCookie(c, SIGN_IN, this.options.prefix) ?? '').split('.');
    deleteCookie(c, SIGN_IN, this.options);
    return state && codeVerifier ? { state, codeVerifier } : null;
  }
}
