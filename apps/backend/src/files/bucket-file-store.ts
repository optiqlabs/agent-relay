import { AwsV4Signer } from 'aws4fetch';
import type { BucketConfig } from '../interfaces/bucket-config.interface.js';
import type { FileStore } from '../interfaces/file-store.interface.js';

const TIMEOUT_MS = 60_000;

/** Keeps files in an S3-compatible bucket. */
export class BucketFileStore implements FileStore {
  constructor(
    private readonly bucket: BucketConfig,
    private readonly send: typeof fetch,
  ) {}

  async put(key: string, content: Uint8Array<ArrayBuffer>): Promise<void> {
    await this.request('PUT', key, content);
  }

  async get(key: string): Promise<ReadableStream<Uint8Array>> {
    const { body } = await this.request('GET', key);
    if (!body) throw new Error('The bucket sent no content');
    return body;
  }

  async remove(key: string): Promise<void> {
    await this.request('DELETE', key);
  }

  private async request(
    method: string,
    key: string,
    body?: Uint8Array<ArrayBuffer>,
  ): Promise<Response> {
    const { accessKeyId, secretAccessKey, region } = this.bucket;
    const signer = new AwsV4Signer({
      method,
      url: this.address(key),
      accessKeyId,
      secretAccessKey,
      region,
      service: 's3',
    });
    const { url, headers } = await signer.sign();
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    const response = await this.send(url, { method, headers, signal, ...(body && { body }) });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`The bucket answered ${method} with HTTP ${response.status}`);
    }
    return response;
  }

  private address(key: string): string {
    const { endpoint, name, pathStyle } = this.bucket;
    const url = new URL(endpoint);
    if (!pathStyle) url.hostname = `${name}.${url.hostname}`;
    url.pathname = pathStyle ? `/${name}/${key}` : `/${key}`;
    return url.href;
  }
}
