import { Plus } from '@primeicons/react/plus';
import { Button } from '@primereact/ui/button';
import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { INBOX_FILTERS } from '../constants/inbox-filters';
import { useAgents } from '../hooks/use-agents';
import type { InboxToolsProps } from '../interfaces/inbox-tools-props.interface';
import { NewThreadDialog } from './new-thread-dialog';
import { SearchBox } from './search-box';
import { SelectField } from './select-field';
import './inbox-tools.css';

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
    <div className="inbox-tools">
      <div className="inbox-tools__top">
        <SearchBox value={text} onChange={onText} />
        <Button
          iconOnly
          aria-label="New thread"
          title="New thread"
          onClick={() => setCreating(true)}
        >
          <Plus />
        </Button>
      </div>
      <div className="inbox-tools__filters">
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
