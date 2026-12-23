import type { InboxFilter } from '@agentrelay/shared';

export interface InboxRequest {
  filter?: InboxFilter | undefined;
  /** Only threads with this agent. */
  agentId?: string | undefined;
  /** Pages back to threads that changed before this time. */
  before?: Date | undefined;
}
