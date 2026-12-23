import { useMemo, type ReactNode } from 'react';
import { AgentsContext } from '../contexts/agents.context';
import { usePolled } from '../hooks/use-polled';
import { fetchAgents } from '../services/agents.service';

const REFRESH_MS = 30_000;

/** Loads the agents once for all pages, so that every page can show their names and logos. */
export function AgentsProvider({ children }: { children: ReactNode }) {
  const { data: agents, error, reload } = usePolled(fetchAgents, REFRESH_MS);
  const directory = useMemo(() => {
    const names = new Map(agents?.map(({ id, name }) => [id, name]));
    const nameOf = (id: string) => (id === 'owner' ? 'you' : (names.get(id) ?? id));
    return { agents, error, reload, nameOf };
  }, [agents, error, reload]);
  return <AgentsContext value={directory}>{children}</AgentsContext>;
}
