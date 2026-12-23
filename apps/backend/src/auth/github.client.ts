import { z } from 'zod';
import type { AuthorizeOptions } from '../interfaces/authorize-options.interface.js';
import type { CodeExchange } from '../interfaces/code-exchange.interface.js';
import type { GithubAccount } from '../interfaces/github-account.interface.js';
import type { GithubConfig } from '../interfaces/github-config.interface.js';

const TIMEOUT_MS = 10_000;
const tokenSchema = z.object({ access_token: z.string().min(1) });
const userSchema = z.object({ id: z.number().int(), login: z.string().min(1) });

/** The page where GitHub asks the owner to sign in. It asks for no permissions. */
export function authorizeUrl(options: AuthorizeOptions): string {
  const url = new URL('https://github.com/login/oauth/authorize');
  url.search = new URLSearchParams({
    client_id: options.clientId,
    redirect_uri: options.redirectUri,
    state: options.state,
    code_challenge: options.codeChallenge,
    code_challenge_method: 'S256',
    allow_signup: 'false',
  }).toString();
  return url.href;
}

/** Trades the code for the account. The GitHub token is not kept. */
export async function fetchAccount(
  request: typeof fetch,
  { clientId, clientSecret }: GithubConfig,
  { code, codeVerifier, redirectUri }: CodeExchange,
): Promise<GithubAccount> {
  const answer = await request('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      code_verifier: codeVerifier,
      redirect_uri: redirectUri,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const token = tokenSchema.safeParse(await answer.json());
  if (!token.success) throw new Error('GitHub refused the sign-in code');

  const profile = await request('https://api.github.com/user', {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token.data.access_token}`,
      'User-Agent': 'agentrelay',
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!profile.ok) throw new Error(`GitHub answered ${profile.status} for the profile`);
  return userSchema.parse(await profile.json());
}
