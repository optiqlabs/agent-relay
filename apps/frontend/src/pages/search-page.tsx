import { Button } from '@primereact/ui/button';
import { InputText } from '@primereact/ui/inputtext';
import { useCallback, useState, type SyntheticEvent, type ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ErrorNotice } from '../components/error-notice';
import { usePolled } from '../hooks/use-polled';
import { searchMessages } from '../services/threads.service';
import './search-page.css';

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const [text, setText] = useState(query);
  const load = useCallback(async () => (query ? searchMessages(query) : undefined), [query]);
  const { data: hits, error, reload } = usePolled(load);

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    setParams(text.trim() ? { q: text.trim() } : {});
  }

  return (
    <main className="page">
      <h1 className="page__title">Search</h1>
      <form className="search" role="search" onSubmit={onSubmit}>
        <InputText
          aria-label="Words to find in messages"
          type="search"
          maxLength={200}
          placeholder="Words in a message"
          value={text}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setText(event.currentTarget.value)}
        />
        <Button type="submit">Search</Button>
      </form>
      <ErrorNotice message={error} onRetry={() => void reload()} />
      {hits?.length === 0 && (
        <p>No message contains “{query}”. Search looks for whole words, so try another form.</p>
      )}
      <ul>
        {hits?.map(({ threadId, title, seq, from, snippet }) => (
          <li key={`${threadId}:${seq}`}>
            <Link className="search__hit" to={`/threads/${threadId}`}>
              <strong>{title}</strong>
              <span className="quiet">
                Message {seq} from {from === 'owner' ? 'you' : from}
              </span>
              <span>{snippet}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
