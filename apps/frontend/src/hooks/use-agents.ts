import { use } from 'react';
import { AgentsContext } from '../contexts/agents.context';
import type { AgentDirectory } from '../interfaces/agent-directory.interface';

export function useAgents(): AgentDirectory {
  const directory = use(AgentsContext);
  if (!directory) throw new Error('useAgents needs an AgentsProvider');
  return directory;
}
