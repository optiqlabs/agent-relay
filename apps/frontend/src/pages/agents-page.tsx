import type { Agent, AgentKey, Serialized } from '@agentrelay/shared';
import { Plus } from '@primeicons/react/plus';
import { Button } from '@primereact/ui/button';
import { useState } from 'react';
import { AddAgentDialog } from '../components/add-agent-dialog';
import { AgentItem } from '../components/agent-item';
import { AgentSetup } from '../components/agent-setup';
import { ErrorNotice } from '../components/error-notice';
import { ReservationList } from '../components/reservation-list';
import { useAgents } from '../hooks/use-agents';
import './agents-page.css';

export function AgentsPage() {
  const { data: agents, error, reload } = useAgents();
  const [adding, setAdding] = useState(false);
  const [setup, setSetup] = useState<{
    agent: Serialized<Agent>;
    agentKey?: string;
  }>();

  async function onAdded({ agentId, key }: AgentKey, kind: Agent['kind']) {
    setAdding(false);
    const createdAt = new Date().toISOString();
    const agent = {
      id: agentId,
      kind,
      canBeWoken: false,
      revoked: false,
      createdAt,
    };
    setSetup({ agent, agentKey: key });
    await reload();
  }

  return (
    <main className="page">
      <header className="page__header">
        <h1 className="page__title">Agents</h1>
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" />
          Add agent
        </Button>
      </header>
      <ErrorNotice message={error} onRetry={() => void reload()} />
      {agents?.length === 0 && <p>No agents yet. Add Claude and Grok to let them work together.</p>}
      <ul className="agents">
        {agents?.map((agent) => (
          <AgentItem
            key={agent.id}
            agent={agent}
            onSetup={(key) => setSetup({ agent, ...(key && { agentKey: key }) })}
            onChanged={reload}
          />
        ))}
      </ul>
      <ReservationList />
      {adding && (
        <AddAgentDialog
          onAdded={(key, kind) => void onAdded(key, kind)}
          onClose={() => setAdding(false)}
        />
      )}
      {setup && <AgentSetup {...setup} onChanged={reload} onClose={() => setSetup(undefined)} />}
    </main>
  );
}
