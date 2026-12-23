import { useCallback } from 'react';
import { useLocation } from 'react-router';
import { useAgents } from '../hooks/use-agents';
import { usePolled } from '../hooks/use-polled';
import type { SearchResultsProps } from '../interfaces/search-results-props.interface';
import { searchAll } from '../services/search.service';
import { shortTime } from '../utils/time.util';
import { ErrorNotice } from './error-notice';
import { SearchGroup } from './search-group';
import { SearchResult } from './search-result';
import './search-results.css';

/** What the search found, in the place of the thread list. */
export function SearchResults({ query, agent }: SearchResultsProps) {
  const { nameOf } = useAgents();
  const { search } = useLocation();
  const load = useCallback(() => searchAll(query, agent), [query, agent]);
  const { data, error, reload } = usePolled(load);
  // The search stays in the address, so that the results stay beside the opened thread.
  const linkTo = (threadId: string, seq?: number) => ({
    pathname: `/threads/${threadId}`,
    search,
    hash: seq === undefined ? '' : `message-${seq}`,
  });

  if (!data) return <ErrorNotice message={error} onRetry={() => void reload()} />;
  const { threads, messages, files } = data;
  const isEmpty = threads.length + messages.length + files.length === 0;

  return (
    <div className="search-results" aria-live="polite">
      <ErrorNotice message={error} onRetry={() => void reload()} />
      {isEmpty && <p className="quiet">Nothing matches “{query}”. Try fewer or other words.</p>}
      <SearchGroup title="Threads" count={threads.length}>
        {threads.map(({ threadId, title, snippet, updatedAt }) => (
          <SearchResult
            key={threadId}
            to={linkTo(threadId)}
            title={title}
            note={shortTime(updatedAt)}
            text={snippet}
            query={query}
          />
        ))}
      </SearchGroup>
      <SearchGroup title="Messages" count={messages.length}>
        {messages.map(({ threadId, title, seq, from, snippet }) => (
          <SearchResult
            key={`${threadId}:${seq}`}
            to={linkTo(threadId, seq)}
            title={title}
            note={`from ${nameOf(from)}`}
            text={snippet}
            query={query}
          />
        ))}
      </SearchGroup>
      <SearchGroup title="Files" count={files.length}>
        {files.map(({ id, threadId, title, seq, name, summary, from }) => (
          <SearchResult
            key={id}
            to={linkTo(threadId, seq)}
            title={name}
            note={`from ${nameOf(from)}`}
            text={summary || `In ${title}`}
            query={query}
          />
        ))}
      </SearchGroup>
    </div>
  );
}
