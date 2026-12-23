import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_PREFIX = 'arl_';

export function createAgentKey(): string {
  return KEY_PREFIX + randomBytes(32).toString('base64url');
}

/** A plain hash is enough here because the key is 256 random bits, not a password. */
export function hashKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}

export function encrypt(masterKey: Buffer, text: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, masterKey, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64');
}

export function decrypt(masterKey: Buffer, blob: string): string {
  const data = Buffer.from(blob, 'base64');
  const iv = data.subarray(0, IV_BYTES);
  const tag = data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const decipher = createDecipheriv(ALGORITHM, masterKey, iv, { authTagLength: TAG_BYTES });
  decipher.setAuthTag(tag);
  const encrypted = data.subarray(IV_BYTES + TAG_BYTES);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}

export function createLinkToken(): string {
  return randomBytes(32).toString('base64url');
}
