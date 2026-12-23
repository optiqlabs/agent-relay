/** What the owner types about an agent. */
export interface AgentDraft {
  name: string;
  about: string;
  /** Names with commas between them. */
  groups: string;
  maxJobs: string;
}
