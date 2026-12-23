export interface OwnerSearchRequest {
  query: string;
  /** Only threads with this agent. */
  agentId?: string | undefined;
}
