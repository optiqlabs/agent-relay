import { ErrorCode } from '@agentrelay/shared';
import type { Context } from 'hono';
import type { z } from 'zod';
import { RelayError } from '../errors/relay.error.js';

export async function readJson<T extends z.ZodType>(c: Context, schema: T): Promise<z.output<T>> {
  const body: unknown = await c.req.json().catch(() => null);
  return check(schema, body);
}

export function check<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const problems = result.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`);
  throw new RelayError(ErrorCode.Invalid, problems.join('; '));
}
