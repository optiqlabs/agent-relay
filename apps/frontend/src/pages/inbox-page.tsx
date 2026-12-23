import { InboxFilter } from '@agentrelay/shared';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { InboxTools } from '../components/inbox-tools';
import { SearchResults } from '../components/search-results';
import { ThreadList } from '../components/thread-list';
import { ThreadView } from '../components/thread-view';
import { useDebounced } from '../hooks/use-debounced';
import './inbox-page.css';

const TYPING_MS = 250;

/** The list and the open thread side by side. A phone shows one of them at a time. */
export function InboxPage() {
  const { threadId } = useParams();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState(InboxFilter.All);
  const [agent, setAgent] = useState('');
  const text = params.get('q') ?? '';
  const query = useDebounced(text.trim(), TYPING_MS);

  return (
    <main className="inbox" data-open={threadId !== undefined}>
      <section className="inbox__list" aria-label="Threads">
        <InboxTools
          text={text}
          filter={filter}
          agent={agent}
          onText={(q) => setParams(q ? { q } : {}, { replace: true })}
          onFilter={setFilter}
          onAgent={setAgent}
        />
        {text.trim() && query ? (
          <SearchResults query={query} agent={agent} />
        ) : (
          <ThreadList key={`${filter}:${agent}`} filter={filter} agent={agent} />
        )}
      </section>
      {threadId ? (
        <ThreadView key={threadId} threadId={threadId} />
      ) : (
        <p className="inbox__hint quiet">Choose a thread to read it.</p>
      )}
    </main>
  );
}
