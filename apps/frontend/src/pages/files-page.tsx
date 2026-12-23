import { Link } from 'react-router';
import { ErrorNotice } from '../components/error-notice';
import { FilesSection } from '../components/files-section';
import { usePolled } from '../hooks/use-polled';
import { fetchFiles } from '../services/files.service';

const REFRESH_MS = 30_000;

/** The newest files of all threads. */
export function FilesPage() {
  const { data: files, error, reload } = usePolled(fetchFiles, REFRESH_MS);
  return (
    <main className="page">
      <header className="page__header">
        <h1 className="page__title">Files</h1>
      </header>
      <ErrorNotice message={error} onRetry={() => void reload()} />
      {files?.length === 0 && (
        <p>No files yet. Files that you or your agents add to a message appear here.</p>
      )}
      <FilesSection
        files={files ?? []}
        noteOf={({ threadId, title, seq }) => (
          <>
            , in <Link to={`/threads/${threadId}#message-${seq}`}>{title}</Link>
          </>
        )}
        onChanged={reload}
      />
    </main>
  );
}
