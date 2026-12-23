import type { Hono } from 'hono';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { listActivity } from '../src/activity/activity.service.js';
import { createApp } from '../src/app.js';
import { forgetOwner } from '../src/auth/owners.service.js';
import { sessions } from '../src/database/collections.js';
import { testConfig } from './helpers/test-config.js';
import { testDb, type TestDatabase } from './helpers/test-database.js';
import { github, PUBLIC_URL, signInOwner } from './helpers/test-owner.js';
import { testRelay } from './helpers/test-relay.js';

const fetchMock = vi.fn<typeof fetch>();
let database: TestDatabase;
let app: Hono;

beforeAll(async () => {
  database = await testDb();
  const { db } = database;
  app = createApp({ db, config: testConfig({ github }), relay: testRelay(db), fetch: fetchMock });
});
beforeEach(() => fetchMock.mockReset());
afterAll(() => database.stop());

function githubAnswers(login: string, id = 1): void {
  fetchMock
    .mockResolvedValueOnce(Response.json({ access_token: 'gh-token' }))
    .mockResolvedValueOnce(Response.json({ id, login }));
}

const cookiesOf = (response: Response) =>
  response.headers.getSetCookie().map((cookie) => cookie.split(';')[0] ?? '');

async function signIn(changeState = (state: string) => state): Promise<Response> {
  const start = await app.request('/auth/github');
  const state = new URL(start.headers.get('location') ?? '').searchParams.get('state') ?? '';
  return app.request(`/auth/github/callback?code=abc&state=${changeState(state)}`, {
    headers: { Cookie: cookiesOf(start).join('; ') },
  });
}

describe('GitHub sign-in', () => {
  it('sends the browser to GitHub with a state and a code challenge', async () => {
    const response = await app.request('/auth/github');
    const url = new URL(response.headers.get('location') ?? '');
    expect(url.origin + url.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: 'client',
      redirect_uri: `${PUBLIC_URL}/auth/github/callback`,
      code_challenge_method: 'S256',
    });
    expect(url.searchParams.has('scope')).toBe(false);
  });

  it('signs the owner in, with a cookie that only the server can read', async () => {
    githubAnswers('OctoCat');
    const response = await signIn();
    expect(response.headers.get('location')).toBe('/');
    const cookie = response.headers.getSetCookie().find((text) => text.includes('_session='));
    expect(cookie).toMatch(/^__Host-/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Secure/);
    expect(cookie).toMatch(/SameSite=Lax/);

    const token = cookie?.split(';')[0]?.split('=')[1] ?? '';
    expect(JSON.stringify(await sessions(database.db).find().toArray())).not.toContain(token);
    const session = await app.request('/api/session', {
      headers: { Cookie: cookiesOf(response).join('; ') },
    });
    expect(await session.json()).toEqual({ login: 'OctoCat', canSignIn: true });
  });

  it('refuses another account and notes it', async () => {
    githubAnswers('stranger');
    const response = await signIn();
    expect(response.headers.get('location')).toBe('/?sign-in=refused');
    expect(cookiesOf(response).join()).not.toContain('_session=');
    expect((await listActivity(database.db))[0]).toMatchObject({
      event: 'sign_in_refused',
      target: 'stranger',
    });
  });

  it('notes the same refused account once', async () => {
    for (let round = 0; round < 2; round += 1) {
      githubAnswers('persistent');
      await signIn();
    }
    const log = await listActivity(database.db);
    expect(log.filter(({ target }) => target === 'persistent')).toHaveLength(1);
  });

  it('refuses another account that took over the login, until the owner allows it', async () => {
    githubAnswers('octocat', 1);
    expect((await signIn()).headers.get('location')).toBe('/');
    githubAnswers('octocat', 2);
    expect((await signIn()).headers.get('location')).toBe('/?sign-in=refused');

    expect(await forgetOwner(database.db, 'OctoCat')).toBe(true);
    expect(await sessions(database.db).countDocuments()).toBe(0);
    githubAnswers('octocat', 2);
    expect((await signIn()).headers.get('location')).toBe('/');
  });

  it.each([
    ['a wrong state', () => signIn((state) => `${state}x`)],
    ['no sign-in cookie', async () => app.request('/auth/github/callback?code=a&state=b')],
  ])('refuses %s without asking GitHub', async (_name, run) => {
    expect((await run()).headers.get('location')).toBe('/?sign-in=failed');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('explains when GitHub refuses the code', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ error: 'bad_verification_code' }));
    vi.spyOn(console, 'error').mockImplementationOnce(() => undefined);
    expect((await signIn()).headers.get('location')).toBe('/?sign-in=failed');
  });
});

describe('sessions', () => {
  it('ends on sign-out', async () => {
    const send = await signInOwner(app, database.db);
    expect((await send('GET', '/api/agents')).status).toBe(200);
    expect((await send('DELETE', '/api/session')).status).toBe(204);
    expect((await send('GET', '/api/agents')).status).toBe(401);
  });

  it('ends when the account is no longer an owner', async () => {
    const send = await signInOwner(app, database.db, 'former-owner');
    expect((await send('GET', '/api/agents')).status).toBe(401);
  });

  it('ends when it expires', async () => {
    const send = await signInOwner(app, database.db);
    await sessions(database.db).updateMany({}, { $set: { expiresAt: new Date(0) } });
    expect((await send('GET', '/api/agents')).status).toBe(401);
  });
});
