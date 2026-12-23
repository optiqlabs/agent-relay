import type { ErrorCode } from '@agentrelay/shared';

/** A refusal that is safe to show to the caller. */
export class RelayError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'RelayError';
  }
}
