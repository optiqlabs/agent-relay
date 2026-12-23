import { InboxFilter, type InboxThread, type Serialized } from '@agentrelay/shared';
import { Plus } from '@primeicons/react/plus';
import { Button } from '@primereact/ui/button';
import { useCallback, useState } from 'react';
import { useAction } from '../hooks/use-action';
import { useAgents } from '../hooks/use-agents';
import { usePolled } from '../hooks/use-polled';
import type { Option } from '../interfaces/option.interface';
import type { ThreadListProps } from '../interfaces/thread-list-props.interface';
import { fetchInbox } from '../services/threads.service';
import { ErrorNotice } from './error-notice';
import { NewThreadDialog } from './new-thread-dialog';
import { SelectField } from './select-field';
import { ThreadListItem } from './thread-list-item';
import './thread-list.css';

const REFRESH_MS = 10_000;

const FILTERS: Option<InboxFilter>[] = [
  { value: InboxFilter.All, label: 'All threads' },
  { value: InboxFilter.Unread, label: 'Unread' },
  { value: InboxFilter.Approval, label: 'Needs your decision' },
  { value: InboxFilter.Waiting, label: 'Waiting for an agent' },
  { value: InboxFilter.Flagged, label: 'No answer' },
];

const EMPTY: Record<InboxFilter, string> = {
  [InboxFilter.All]: 'No threads yet. Start one to give your agents a job.',
  [InboxFilter.Unread]: 'You have read everything.',
  [InboxFilter.Approval]: 'No agent needs a decision from you.',
  [InboxFilter.Waiting]: 'No agent has work waiting.',
  [InboxFilter.Flagged]: 'Every agent has answered.',
};

export function ThreadList({ filter, agent, onFilter, onAgent }: ThreadListProps) {
  const load = useCallback(() => fetchInbox(filter, agent), [filter, agent]);
  const { data, error, reload } = usePolled(load, REFRESH_MS);
  const { data: agents = [] } = useAgents();
  const [older, setOlder] = useState<{
    threads: Serialized<InboxThread>[];
    hasMore: boolean;
  }>();
  const [creating, setCreating] = useState(false);
  const more = useAction();

  const newest = data?.threads ?? [];
  const shown = new Set(newest.map((thread) => thread.threadId));
  const threads = [...newest, ...(older?.threads ?? []).filter((t) => !shown.has(t.threadId))];
  const hasMore = older?.hasMore ?? data?.hasMore ?? false;

  async function loadOlder() {
    const page = await fetchInbox(filter, agent, threads.at(-1)?.updatedAt);
    setOlder({
      threads: [...(older?.threads ?? []), ...page.threads],
      hasMore: page.hasMore,
    });
  }

  const agentOptions = [
    { value: '', label: 'Every agent' },
    ...agents.map(({ id }) => ({ value: id, label: id })),
  ];

  return (
    <section className="thread-list" aria-label="Threads">
      <div className="thread-list__tools">
        <SelectField label="Show" value={filter} options={FILTERS} onChange={onFilter} />
        <SelectField label="Agent" value={agent} options={agentOptions} onChange={onAgent} />
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" />
          New thread
        </Button>
      </div>
      <ErrorNotice message={error ?? more.error} onRetry={() => void reload()} />
      {data && threads.length === 0 && <p className="thread-list__empty quiet">{EMPTY[filter]}</p>}
      <ul className="thread-list__items">
        {threads.map((thread) => (
          <ThreadListItem key={thread.threadId} thread={thread} />
        ))}
      </ul>
      {hasMore && (
        <Button variant="text" disabled={more.busy} onClick={() => void more.run(loadOlder)}>
          Show older threads
        </Button>
      )}
      {creating && <NewThreadDialog agents={agents} onClose={() => setCreating(false)} />}
    </section>
  );
}
