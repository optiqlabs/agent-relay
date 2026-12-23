import { ErrorCode } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { revokeAgent } from '../src/agents/agents.service.js';
import { reservations } from '../src/database/collections.js';
import {
  endReservation,
  listReservations,
  releasePaths,
  reservePaths,
} from '../src/reservations/reservations.service.js';
import { normalisePath, pathsOverlap } from '../src/utils/path.util.js';
import { claude, grok } from './helpers/actors.js';
import { relayDatabase } from './helpers/relay-fixture.js';
import type { TestDatabase } from './helpers/test-database.js';

const project = 'octocat/site';
let database: TestDatabase;
let db: Db;

beforeAll(async () => {
  database = await relayDatabase();
  ({ db } = database);
});
afterAll(() => database.stop());
beforeEach(() => reservations(db).deleteMany({}));

const paths = async () => (await listReservations(db)).map(({ path }) => path);

describe('reservations', () => {
  it('refuses all paths when another agent holds one, and names the holder', async () => {
    await reservePaths(db, claude, { project, paths: ['src/api/'] });
    const attempt = reservePaths(db, grok, { project, paths: ['README.md', 'src/api/app.ts'] });
    await expect(attempt).rejects.toMatchObject({
      code: ErrorCode.Claimed,
      message: expect.stringContaining('src/api by claude until') as string,
    });
    expect(await paths()).toEqual(['src/api']);
  });

  it('allows other paths, other projects and a repeat by the holder', async () => {
    await reservePaths(db, claude, { project, paths: ['src/api'], minutes: 5 });
    await reservePaths(db, grok, { project, paths: ['src/api-docs'] });
    await reservePaths(db, grok, { project: 'octocat/other', paths: ['src/api'] });
    const { until } = await reservePaths(db, claude, {
      project: 'Octocat/Site ',
      paths: ['./src/api'],
    });
    expect(until.getTime()).toBeGreaterThan(Date.now() + 50 * 60_000);
    expect(await paths()).toHaveLength(3);
  });

  it('never gives one path to two agents that ask together', async () => {
    for (let round = 0; round < 10; round += 1) {
      await reservations(db).deleteMany({});
      const results = await Promise.allSettled(
        [claude, grok].map((agent) => reservePaths(db, agent, { project, paths: ['a'] })),
      );
      const granted = results.filter(({ status }) => status === 'fulfilled').length;
      expect(granted).toBeLessThanOrEqual(1);
      expect(await paths()).toHaveLength(granted);
    }
  });

  it('frees a path when it expires, is released, or its agent is revoked', async () => {
    const take = (agent: typeof claude) => reservePaths(db, agent, { project, paths: ['a', 'b'] });
    await take(claude);
    await reservations(db).updateMany({}, { $set: { until: new Date(Date.now() - 1) } });
    await take(grok);
    expect(await releasePaths(db, grok, project, ['a'])).toBe(1);
    expect(await paths()).toEqual(['b']);
    await revokeAgent(db, 'grok');
    expect(await paths()).toEqual([]);
  });

  it('lets the owner end one', async () => {
    await reservePaths(db, claude, { project, paths: ['a'] });
    const [reservation] = await listReservations(db);
    await endReservation(db, reservation?.id ?? '');
    expect(await paths()).toEqual([]);
    await expect(endReservation(db, 'res_gone')).rejects.toMatchObject({
      code: ErrorCode.NotFound,
    });
  });

  it.each([[[]], [['../x']], [['src/*.ts']], [['']]])('refuses the paths %j', async (invalid) => {
    const attempt = reservePaths(db, claude, { project, paths: invalid });
    await expect(attempt).rejects.toMatchObject({ code: ErrorCode.Invalid });
  });
});

it('compares paths by folder', () => {
  expect(normalisePath('/src//api/**')).toBe('src/api');
  expect(normalisePath('.')).toBe('.');
  expect(pathsOverlap('src', 'src/a.ts')).toBe(true);
  expect(pathsOverlap('src', 'src2')).toBe(false);
  expect(pathsOverlap('.', 'src2')).toBe(true);
});
