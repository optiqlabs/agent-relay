export interface ClaimRequest {
  threadId: string;
  /** Who the wake-up was for. A run that uses another agent's connector is refused. */
  agentId?: string | undefined;
  minutes?: number | undefined;
}
