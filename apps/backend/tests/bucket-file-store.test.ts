import { expect, it, vi } from 'vitest';
import { BucketFileStore } from '../src/files/bucket-file-store.js';
import type { BucketConfig } from '../src/interfaces/bucket-config.interface.js';

const bucket: BucketConfig = {
  endpoint: 'https://s3.test',
  name: 'relay',
  region: 'auto',
  accessKeyId: 'key-id',
  secretAccessKey: 'secret-key',
  pathStyle: false,
};

it('signs each request and never sends the secret', async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValue(new Response(null));
  await new BucketFileStore(bucket, send).put('file_1', new TextEncoder().encode('hi'));

  const [url, init] = send.mock.calls[0] ?? [];
  const headers = new Headers(init?.headers);
  expect(url).toEqual(new URL('https://relay.s3.test/file_1'));
  expect(headers.get('authorization')).toContain('AWS4-HMAC-SHA256 Credential=key-id/');
  expect(JSON.stringify([...headers])).not.toContain('secret-key');
});

it('can put the bucket in the path, and reports a refusal', async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValue(new Response('no', { status: 403 }));
  const store = new BucketFileStore({ ...bucket, pathStyle: true }, send);
  await expect(store.get('file_1')).rejects.toThrow('HTTP 403');
  expect(send.mock.calls[0]?.[0]).toEqual(new URL('https://s3.test/relay/file_1'));
});
