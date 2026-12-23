import type { Db } from 'mongodb';
import type { WakeDependencies } from '../../src/interfaces/wake-dependencies.interface.js';
import { RelayService } from '../../src/relay/relay.service.js';
import { testConfig } from './test-config.js';

const noFetch: typeof fetch = () => Promise.reject(new Error('This test must not wake anyone'));

export function wakeDependencies(db: Db, fetch = noFetch): WakeDependencies {
  return { db, masterKey: testConfig().masterKey, fetch };
}

export function testRelay(db: Db, fetch = noFetch): RelayService {
  return new RelayService(wakeDependencies(db, fetch));
}
