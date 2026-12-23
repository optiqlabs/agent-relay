/** Keeps the content of files, by key. */
export interface FileStore {
  put(key: string, content: Uint8Array<ArrayBuffer>): Promise<void>;
  get(key: string): Promise<ReadableStream<Uint8Array>>;
  remove(key: string): Promise<void>;
}
