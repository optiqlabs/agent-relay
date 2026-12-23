import type { Activity, Serialized } from '@agentrelay/shared';
import { Button, EmptyState } from '@agentrelay/ui';
import { History } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { AgentName } from '../components/agent-name';
import { AppTable } from '../components/app-table';
import { ArchivePanel } from '../components/archive-panel';
import { ErrorNotice } from '../components/error-notice';
import { NameCell } from '../components/name-cell';
import { Page } from '../components/page';
import { TableRow } from '../components/table-row';
import { TextCell } from '../components/text-cell';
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
    <Page
      title="Activity"
      subtitle="Every sign-in and every change to your agents and threads."
      icon={<History />}
    >
      <ArchivePanel />
      <ErrorNotice message={error ?? more.error} onRetry={() => void reload()} />
      {newest?.length === 0 && (
        <EmptyState artwork icon={<History />} title="Nothing has been changed yet" />
      )}
      {entries.length > 0 && (
        <AppTable label="Activity" columns={COLUMNS} rows={entries}>
          {({ id, event, target, at }) => (
            <TableRow key={id}>
              <NameCell alone name={ACTIVITY_LABELS[event]} />
              <TextCell>
                {target.startsWith('thr_') ? (
                  <Link className="link" to={`/threads/${target}`}>
                    Open the thread
                  </Link>
                ) : (
                  <AgentName id={target} />
                )}
              </TextCell>
              <TextCell quiet>
                <time dateTime={at}>{fullTime(at)}</time>
              </TextCell>
            </TableRow>
          )}
        </AppTable>
      )}
      {hasMore && (
        <Button
          variant="outline"
          className="justify-self-center"
          disabled={more.busy}
          onClick={() => void more.run(loadOlder)}
        >
          Show older activity
        </Button>
      )}
    </Page>
  );
}
