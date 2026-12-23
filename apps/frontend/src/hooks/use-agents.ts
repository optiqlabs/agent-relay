import { fetchAgents } from '../services/agents.service';
import { usePolled } from './use-polled';

export function useAgents() {
  return usePolled(fetchAgents);
}
