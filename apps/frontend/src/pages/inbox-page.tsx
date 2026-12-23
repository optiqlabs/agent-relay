import { InboxFilter } from '@agentrelay/shared';
import { useState } from 'react';
import { useParams } from 'react-router';
import { ThreadList } from '../components/thread-list';
import { ThreadView } from '../components/thread-view';
import './inbox-page.css';

/** The list and the open thread side by side. A phone shows one of them at a time. */
export function InboxPage() {
  const { threadId } = useParams();
  const [filter, setFilter] = useState(InboxFilter.All);
  const [agent, setAgent] = useState('');

  return (
    <main className="inbox" data-open={threadId !== undefined}>
      <ThreadList
        key={`${filter}:${agent}`}
        filter={filter}
        agent={agent}
        onFilter={setFilter}
        onAgent={setAgent}
      />
      {threadId ? (
        <ThreadView key={threadId} threadId={threadId} />
      ) : (
        <p className="inbox__hint quiet">Choose a thread to read it.</p>
      )}
    </main>
  );
}
