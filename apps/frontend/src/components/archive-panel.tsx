import { Button } from '@agentrelay/ui';
import { useAction } from '../hooks/use-action';
import { usePolled } from '../hooks/use-polled';
import { fetchArchive, runArchive } from '../services/archive.service';
import { fullTime } from '../utils/time.util';
import { ErrorNotice } from './error-notice';

const REFRESH_MS = 60_000;

/** The state of the copy on GitHub. Shows nothing while no archive is set up. */
export function ArchivePanel() {
  const { data: status, error, reload } = usePolled(fetchArchive, REFRESH_MS);
  const { busy, error: actionError, run } = useAction();
  if (!status?.repository) return <ErrorNotice message={error} />;

  const { repository, lastSuccessAt, error: failure } = status;
  return (
    <section className="grid gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-bold tracking-tight">Copy on GitHub</h2>
          <p className="quiet">
            Threads are copied to{' '}
            <a
              className="link"
              href={`https://github.com/${repository}`}
              target="_blank"
              rel="noreferrer"
            >
              {repository}
            </a>{' '}
            once a day.{' '}
            {lastSuccessAt ? `Last copied ${fullTime(lastSuccessAt)}.` : 'Not copied yet.'}
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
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
