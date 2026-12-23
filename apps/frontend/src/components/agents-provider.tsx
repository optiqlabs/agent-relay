import { useMemo, type ReactNode } from 'react';
import { AgentsContext } from '../contexts/agents.context';
import { usePolled } from '../hooks/use-polled';
import { fetchAgents } from '../services/agents.service';

const REFRESH_MS = 30_000;

/** Loads the agents once for all pages, so that every page can show their names and logos. */
export function AgentsProvider({ children }: { children: ReactNode }) {
  const { data, error, reload } = usePolled(fetchAgents, REFRESH_MS);
  const directory = useMemo(() => {
    const known = new Map(data?.map((agent) => [agent.id, agent]));
    const nameOf = (id: string) => {
      if (id === 'owner') return 'you';
      const agent = known.get(id);
      return agent?.deleted ? `${agent.name} (deleted)` : (agent?.name ?? id);
    };
    const kindOf = (id: string) => known.get(id)?.kind;
    return { agents: data?.filter(({ deleted }) => !deleted), error, reload, nameOf, kindOf };
  }, [data, error, reload]);
  return <AgentsContext value={directory}>{children}</AgentsContext>;
}
