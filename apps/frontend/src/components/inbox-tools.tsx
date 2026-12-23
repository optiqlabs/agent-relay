import { Button } from '@agentrelay/ui';
import { Plus } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { INBOX_FILTERS } from '../constants/inbox-filters';
import { useAgents } from '../hooks/use-agents';
import type { InboxToolsProps } from '../interfaces/inbox-tools-props.interface';
import { NewThreadDialog } from './new-thread-dialog';
import { SearchBox } from './search-box';
import { SelectField } from './select-field';

/** The search and the filters above the thread list. */
export function InboxTools(props: InboxToolsProps) {
  const { text, filter, agent, onText, onFilter, onAgent } = props;
  const { agents = [] } = useAgents();
  const [creating, setCreating] = useState(false);
  const agentOptions = [
    { value: '', label: 'Every agent' },
    ...agents.map(({ id, name }) => ({ value: id, label: name })),
  ];

  return (
    <div className="grid shrink-0 gap-3 border-b px-4 py-4 lg:py-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold tracking-tight sm:text-xl">Inbox</h1>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus aria-hidden />
          New thread
        </Button>
      </div>
      <SearchBox value={text} onChange={onText} />
      <div className="flex gap-2">
        {/* The search looks through all threads, whatever their state. */}
        {!text.trim() && (
          <SelectField label="Show" value={filter} options={INBOX_FILTERS} onChange={onFilter} />
        )}
        <SelectField label="Agent" value={agent} options={agentOptions} onChange={onAgent} />
      </div>
      <AnimatePresence>
        {creating && <NewThreadDialog agents={agents} onClose={() => setCreating(false)} />}
      </AnimatePresence>
    </div>
  );
}
