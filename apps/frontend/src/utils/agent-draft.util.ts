import type { Agent } from '@agentrelay/shared';
import type { AgentDraft } from '../interfaces/agent-draft.interface';

export const EMPTY_AGENT_DRAFT: AgentDraft = {
  name: '',
  about: '',
  groups: 'general',
  maxJobs: '1',
};

type Profile = Pick<Agent, 'name' | 'about' | 'groups' | 'maxJobs'>;

export function toAgentDraft({ name, about, groups, maxJobs }: Profile): AgentDraft {
  return { name, about, groups: groups.join(', '), maxJobs: String(maxJobs) };
}

export function fromAgentDraft({ name, about, groups, maxJobs }: AgentDraft): Profile {
  return {
    name: name.trim(),
    about: about.trim(),
    groups: groups
      .split(',')
      .map((group) => group.trim())
      .filter(Boolean),
    maxJobs: Number(maxJobs),
  };
}
