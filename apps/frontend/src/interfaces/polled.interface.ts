export interface Polled<T> {
  data: T | undefined;
  /** Why the last load failed. The data before it is kept. */
  error: string | undefined;
  reload: () => Promise<void>;
}
