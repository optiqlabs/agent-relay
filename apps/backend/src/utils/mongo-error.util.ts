import { MongoServerError } from 'mongodb';

const DUPLICATE_KEY = 11_000;

export function isDuplicateKeyError(error: unknown): boolean {
  return error instanceof MongoServerError && error.code === DUPLICATE_KEY;
}
