import { ActivityEvent, ErrorCode, isScheduled, type WakeResult } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { recordActivity } from '../activity/activity.service.js';
import {
  MAX_WAKE_HEADER_LENGTH,
  MAX_WAKE_HEADERS,
  RESERVED_WAKE_HEADERS,
} from '../constants/agents.js';
import { agents } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import type { AgentRecord, WakeHeader, WakeTarget } from '../interfaces/agent-record.interface.js';
import type { WakeChange, WakeHeaderChange } from '../interfaces/wake-change.interface.js';
import type { WakeDependencies } from '../interfaces/wake-dependencies.interface.js';
import { encrypt } from '../utils/crypto.util.js';
import { newId } from '../utils/id.util.js';
import { sendWake } from '../wake/wake-sender.js';
import { requireActiveAgent } from './agents.service.js';

const HEADER_NAME = /^[A-Za-z0-9!#$%&'*+.^_`|~-]{1,100}$/;
const HEADER_VALUE = /^[\x21-\x7e]([\x20-\x7e]*[\x21-\x7e])?$/;

/** Saves how to wake an agent. A key or header value that is left out stays as it was. */
export async function setWake(
  db: Db,
  masterKey: Buffer,
  agentId: string,
  change: WakeChange,
): Promise<void> {
  if (!URL.canParse(change.url) || new URL(change.url).protocol !== 'https:') {
    refuse('The wake URL must start with https://');
  }
  const { kind, wake: saved } = await requireActiveAgent(db, agentId);
  if (isScheduled(kind)) refuse('This agent looks for work on its own schedule, without a webhook');
  // A saved key must never go to another server than the one it was entered for.
  const kept =
    saved && new URL(saved.url).origin === new URL(change.url).origin ? saved : undefined;
  if (saved && !kept && isIncomplete(change, saved)) {
    refuse('The address is on another server, so enter the key and every header value again');
  }

  const encryptedSecret = readSecret(masterKey, change.secret, kept);
  const headers = (change.headers ?? []).map((header) => readHeader(masterKey, header, kept));
  checkHeaders(headers, encryptedSecret !== undefined);

  const wake: WakeTarget = {
    url: change.url,
    ...(encryptedSecret && { encryptedSecret }),
    ...(headers.length > 0 && { headers }),
  };
  await agents(db).updateOne({ _id: agentId }, { $set: { wake } });
  await recordActivity(db, ActivityEvent.WakeChanged, agentId);
}

export async function removeWake(db: Db, agentId: string): Promise<void> {
  await requireActiveAgent(db, agentId);
  await agents(db).updateOne({ _id: agentId }, { $unset: { wake: '' } });
  await recordActivity(db, ActivityEvent.WakeRemoved, agentId);
}

/** Starts the agent once without a thread. A working agent answers by calling the relay. */
export async function testWake(deps: WakeDependencies, agentId: string): Promise<WakeResult> {
  const { kind, wake } = await requireActiveAgent(deps.db, agentId);
  if (!wake) refuse('Save the wake URL first');
  const event = { event_id: newId('evt'), agent: agentId, test: true as const };
  const result = await sendWake(deps, kind, wake, event);
  await saveWakeResult(deps.db, agentId, result);
  await recordActivity(deps.db, ActivityEvent.WakeTested, agentId);
  return result;
}

export async function saveWakeResult(db: Db, agentId: string, last: WakeResult): Promise<void> {
  await agents(db).updateOne(
    { _id: agentId, wake: { $exists: true } },
    { $set: { 'wake.last': last } },
  );
}

function isIncomplete({ secret, headers = [] }: WakeChange, saved: WakeTarget): boolean {
  return (
    (secret === undefined && saved.encryptedSecret !== undefined) ||
    headers.some(({ value }) => value === undefined)
  );
}

function readSecret(
  masterKey: Buffer,
  secret: string | undefined,
  kept: WakeTarget | undefined,
): string | undefined {
  if (secret === undefined) return kept?.encryptedSecret;
  if (secret === '') return undefined;
  if (!/^[\x21-\x7e]+$/.test(secret)) refuse('The wake key contains spaces or special characters');
  return encrypt(masterKey, secret);
}

function readHeader(
  masterKey: Buffer,
  { name, value }: WakeHeaderChange,
  kept: AgentRecord['wake'],
): WakeHeader {
  if (!HEADER_NAME.test(name)) refuse(`"${name}" is not a header name`);
  if (RESERVED_WAKE_HEADERS.includes(name.toLowerCase())) refuse(`${name} is set by the relay`);
  if (value === undefined) {
    const same = kept?.headers?.find((header) => header.name === name);
    return same ?? refuse(`Enter the value of ${name}`);
  }
  if (value.length > MAX_WAKE_HEADER_LENGTH || !HEADER_VALUE.test(value)) {
    refuse(`The value of ${name} is empty, too long or has special characters`);
  }
  return { name, encryptedValue: encrypt(masterKey, value) };
}

function checkHeaders(headers: WakeHeader[], hasSecret: boolean): void {
  if (headers.length > MAX_WAKE_HEADERS) refuse(`Use at most ${MAX_WAKE_HEADERS} headers`);
  const names = headers.map(({ name }) => name.toLowerCase());
  if (new Set(names).size < names.length) refuse('Two headers have the same name');
  if (hasSecret && names.includes('authorization')) {
    refuse('Use either the key or an Authorization header, not both');
  }
}

function refuse(message: string): never {
  throw new RelayError(ErrorCode.Invalid, message);
}
