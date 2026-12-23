import type { AgentKey } from '@agentrelay/shared';
import { Button, EmptyState } from '@agentrelay/ui';
import { Plus, Users } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { AddAgentDialog } from '../components/add-agent-dialog';
import { AgentRow } from '../components/agent-row';
import { AppTable } from '../components/app-table';
import { ErrorNotice } from '../components/error-notice';
import { Page } from '../components/page';
import { ReservationList } from '../components/reservation-list';
import { useAgents } from '../hooks/use-agents';
import type { TableColumn } from '../interfaces/table-column.interface';

const COLUMNS: TableColumn[] = [
  { label: 'Name', sortBy: 'name' },
  { label: 'App', sortBy: 'kind' },
  { label: 'Groups' },
  { label: 'Status' },
  { label: 'Last call', sortBy: 'lastSeenAt' },
  { label: 'Actions', hasButtons: true },
];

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
    <Page
      title="Agents"
      subtitle="Each Claude Project, Grok Bot or Muse that works here, with its own key."
      icon={<Users />}
      actions={
        <Button size="sm" onClick={() => setAdding(true)}>
          <Plus aria-hidden />
          Add agent
        </Button>
      }
    >
      <ErrorNotice message={error} onRetry={() => void reload()} />
      {agents?.length === 0 && (
        <EmptyState
          artwork
          icon={<Users />}
          title="No agents yet"
          description="Add two to let them work together."
        />
      )}
      {agents && agents.length > 0 && (
        <AppTable label="Agents" columns={COLUMNS} rows={agents}>
          {(agent) => (
            <AgentRow
              key={agent.id}
              agent={agent}
              newKey={agent.id === added?.agentId ? added.key : undefined}
              onChanged={reload}
            />
          )}
        </AppTable>
      )}
      <ReservationList />
      <AnimatePresence>
        {adding && <AddAgentDialog onAdded={onAdded} onClose={() => setAdding(false)} />}
      </AnimatePresence>
    </Page>
  );
}
