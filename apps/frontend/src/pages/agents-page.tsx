import type { AgentKey } from '@agentrelay/shared';
import { Plus } from '@primeicons/react/plus';
import { Button } from '@primereact/ui/button';
import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { AddAgentDialog } from '../components/add-agent-dialog';
import { AgentItem } from '../components/agent-item';
import { ErrorNotice } from '../components/error-notice';
import { ReservationList } from '../components/reservation-list';
import { useAgents } from '../hooks/use-agents';
import './agents-page.css';

export function AgentsPage() {
  const { agents, error, reload } = useAgents();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState<AgentKey>();

  async function onAdded(agent: AgentKey) {
    // First the key, because the new agent opens its setup as soon as it is in the list.
    setAdded(agent);
    setAdding(false);
    await reload();
  }

  return (
    <main className="page">
      <header className="page__header">
        <h1 className="page__title">Agents</h1>
        <Button size="small" onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" />
          Add agent
        </Button>
      </header>
      <ErrorNotice message={error} onRetry={() => void reload()} />
      {agents?.length === 0 && <p>No agents yet. Add two to let them work together.</p>}
      <ul className="agents">
        <AnimatePresence initial={false}>
          {agents?.map((agent) => (
            <AgentItem
              key={agent.id}
              agent={agent}
              newKey={agent.id === added?.agentId ? added.key : undefined}
              onChanged={reload}
            />
          ))}
        </AnimatePresence>
      </ul>
      <ReservationList />
      <AnimatePresence>
        {adding && <AddAgentDialog onAdded={onAdded} onClose={() => setAdding(false)} />}
      </AnimatePresence>
    </main>
  );
}
