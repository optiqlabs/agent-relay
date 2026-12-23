import type { FileStore } from '../../src/interfaces/file-store.interface.js';

export class MemoryFileStore implements FileStore {
  readonly contents = new Map<string, Uint8Array<ArrayBuffer>>();

  async put(key: string, content: Uint8Array<ArrayBuffer>): Promise<void> {
    this.contents.set(key, content);
    return Promise.resolve();
  }

  async get(key: string): Promise<ReadableStream<Uint8Array>> {
    const content = this.contents.get(key);
    if (!content) throw new Error('No such key');
    return Promise.resolve(new Blob([content]).stream());
  }

  async remove(key: string): Promise<void> {
    this.contents.delete(key);
    return Promise.resolve();
  }
}
