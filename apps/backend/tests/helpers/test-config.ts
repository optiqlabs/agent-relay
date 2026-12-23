import type { AppConfig } from '../../src/interfaces/config.interface.js';

export function testConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    mongoUri: 'mongodb://unused',
    mongoDatabase: 'unused',
    masterKey: Buffer.alloc(32, 7),
    port: 3000,
    publicUrl: 'https://relay.test',
    frontendDir: '/nonexistent',
    ...overrides,
  };
}
