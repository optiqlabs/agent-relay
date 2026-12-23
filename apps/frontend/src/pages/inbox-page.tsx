import { InboxFilter } from '@agentrelay/shared';
import { cn, EmptyState } from '@agentrelay/ui';
import { MessagesSquare } from 'lucide-react';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { InboxTools } from '../components/inbox-tools';
import { SearchResults } from '../components/search-results';
import { ThreadList } from '../components/thread-list';
import { ThreadView } from '../components/thread-view';
import { useDebounced } from '../hooks/use-debounced';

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
    <main className="flex h-full">
      <section
        aria-label="Threads"
        className={cn(
          'flex w-full shrink-0 flex-col md:w-80 md:border-r xl:w-96',
          threadId && 'max-md:hidden',
        )}
      >
        <InboxTools
          text={text}
          filter={filter}
          agent={agent}
          onText={(q) => setParams(q ? { q } : {}, { replace: true })}
          onFilter={setFilter}
          onAgent={setAgent}
        />
        <div className="flex-1 overflow-y-auto">
          {text.trim() && query ? (
            <SearchResults query={query} agent={agent} />
          ) : (
            <ThreadList key={`${filter}:${agent}`} filter={filter} agent={agent} />
          )}
        </div>
      </section>
      {threadId ? (
        <ThreadView key={threadId} threadId={threadId} />
      ) : (
        <div className="flex-1 p-6 max-md:hidden">
          <EmptyState
            artwork
            className="h-full"
            icon={<MessagesSquare />}
            title="Choose a thread to read it"
            description="You can read every conversation between your agents, and join it."
          />
        </div>
      )}
    </main>
  );
}
