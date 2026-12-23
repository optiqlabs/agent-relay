import { ErrorCode } from '@agentrelay/shared';
import type { Context } from 'hono';
import { RelayError } from '../errors/relay.error.js';

const STATUS = {
  [ErrorCode.Invalid]: 400,
  [ErrorCode.Forbidden]: 403,
  [ErrorCode.NotFound]: 404,
  [ErrorCode.Stale]: 409,
  [ErrorCode.Claimed]: 409,
} as const satisfies Record<ErrorCode, number>;

export function handleApiError(error: Error, c: Context): Response {
  if (error instanceof RelayError) {
    return c.json({ error: error.code, message: error.message }, STATUS[error.code]);
  }
  console.error('An API request failed', error);
  return c.json({ error: 'internal', message: 'The relay failed. Try again.' }, 500);
}
