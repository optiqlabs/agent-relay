import { Button } from '@primereact/ui/button';
import { useAction } from '../hooks/use-action';
import { usePolled } from '../hooks/use-polled';
import { fetchArchive, runArchive } from '../services/archive.service';
import { fullTime } from '../utils/time.util';
import { ErrorNotice } from './error-notice';
import './archive-panel.css';

const REFRESH_MS = 60_000;

/** The state of the copy on GitHub. Shows nothing while no archive is set up. */
export function ArchivePanel() {
  const { data: status, error, reload } = usePolled(fetchArchive, REFRESH_MS);
  const { busy, error: actionError, run } = useAction();
  if (!status?.repository) return <ErrorNotice message={error} />;

  const { repository, lastSuccessAt, error: failure } = status;
  return (
    <section className="archive">
      <div className="archive__row">
        <p>
          Threads are copied to{' '}
          <a href={`https://github.com/${repository}`} target="_blank" rel="noreferrer">
            {repository}
          </a>{' '}
          once a day.{' '}
          <span className="quiet">
            {lastSuccessAt ? `Last copied ${fullTime(lastSuccessAt)}.` : 'Not copied yet.'}
          </span>
        </p>
        <Button
          size="small"
          variant="outlined"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await runArchive();
              await reload();
            })
          }
        >
          {busy ? 'Copying…' : 'Copy now'}
        </Button>
      </div>
      <ErrorNotice
        message={actionError ?? error ?? (failure && `The last copy failed. ${failure}.`)}
      />
    </section>
  );
}
