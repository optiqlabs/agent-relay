/** What the owner can change about an agent at any time. */
export interface AgentProfile {
  name: string;
  about: string;
  groups: string[];
  maxJobs: number;
}
