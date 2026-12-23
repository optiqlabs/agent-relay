import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/config.js';

const valid = { MONGODB_URI: 'mongodb://localhost', MASTER_KEY: 'ab'.repeat(32) };

describe('loadConfig', () => {
  it('reads valid settings and fills in defaults', () => {
    const config = loadConfig(valid);
    expect(config.masterKey).toHaveLength(32);
    expect(config).toMatchObject({ port: 3000, mongoDatabase: 'agentrelay' });
  });

  it('refuses a MASTER_KEY that is not 32 bytes, without printing it', () => {
    const shortKey = 'ab'.repeat(31);
    expect(() => loadConfig({ ...valid, MASTER_KEY: shortKey })).toThrow(/MASTER_KEY/);
    expect(() => loadConfig({ ...valid, MASTER_KEY: shortKey })).not.toThrow(shortKey);
  });
});
