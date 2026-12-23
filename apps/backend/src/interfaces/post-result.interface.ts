import type { ThreadStatus } from '@agentrelay/shared';

export interface PostResult {
  seq: number;
  status: ThreadStatus;
  duplicate: boolean;
}
