export interface WakeHeaderChange {
  name: string;
  /** Leave out to keep the saved value. */
  value?: string | undefined;
}

export interface WakeChange {
  url: string;
  /** Leave out to keep the saved key, and send an empty text to remove it. */
  secret?: string | undefined;
  /** The whole new list. */
  headers?: WakeHeaderChange[] | undefined;
}
