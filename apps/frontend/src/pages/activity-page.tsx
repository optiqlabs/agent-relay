import type { Activity, Serialized } from '@agentrelay/shared';
import { Button } from '@primereact/ui/button';
import { DataTable } from '@primereact/ui/datatable';
import { useState } from 'react';
import { Link } from 'react-router';
import { AgentName } from '../components/agent-name';
import { AppTable } from '../components/app-table';
import { ArchivePanel } from '../components/archive-panel';
import { ErrorNotice } from '../components/error-notice';
import { TableRow } from '../components/table-row';
import { ACTIVITY_LABELS } from '../constants/activity-labels';
import { useAction } from '../hooks/use-action';
import { usePolled } from '../hooks/use-polled';
import { fetchActivity } from '../services/activity.service';
import { fullTime } from '../utils/time.util';

const PAGE_SIZE = 50;

const COLUMNS = [{ label: 'Event' }, { label: 'About' }, { label: 'When' }];

const loadNewest = () => fetchActivity();

export function ActivityPage() {
  const { data: newest, error, reload } = usePolled(loadNewest);
  const [older, setOlder] = useState<Serialized<Activity[]>>([]);
  const [lastPage, setLastPage] = useState<number>();
  const more = useAction();
  const entries = [...(newest ?? []), ...older];
  const hasMore = (lastPage ?? newest?.length ?? 0) === PAGE_SIZE;

  async function loadOlder() {
    const page = await fetchActivity(entries.at(-1)?.at);
    setOlder([...older, ...page]);
    setLastPage(page.length);
  }

  return (
    <main className="page">
      <header className="page__header">
        <h1 className="page__title">Activity</h1>
      </header>
      <div className="page__body">
        <ArchivePanel />
        <ErrorNotice message={error ?? more.error} onRetry={() => void reload()} />
        {newest?.length === 0 && <p className="page__note">Nothing has been changed yet.</p>}
        {entries.length > 0 && (
          <AppTable label="Activity" columns={COLUMNS} rows={entries}>
            {({ id, event, target, at }) => (
              <TableRow key={id}>
                <DataTable.Cell>
                  <strong>{ACTIVITY_LABELS[event]}</strong>
                </DataTable.Cell>
                <DataTable.Cell>
                  {target.startsWith('thr_') ? (
                    <Link to={`/threads/${target}`}>Open the thread</Link>
                  ) : (
                    <AgentName id={target} />
                  )}
                </DataTable.Cell>
                <DataTable.Cell className="table__small table__nowrap">
                  <time dateTime={at}>{fullTime(at)}</time>
                </DataTable.Cell>
              </TableRow>
            )}
          </AppTable>
        )}
        {hasMore && (
          <p className="page__note">
            <Button
              size="small"
              variant="text"
              disabled={more.busy}
              onClick={() => void more.run(loadOlder)}
            >
              Show older activity
            </Button>
          </p>
        )}
      </div>
    </main>
  );
}
