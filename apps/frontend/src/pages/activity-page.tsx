import { ActivityEvent, type Activity, type Serialized } from '@agentrelay/shared';
import { Button } from '@primereact/ui/button';
import { useState } from 'react';
import { Link } from 'react-router';
import { ArchivePanel } from '../components/archive-panel';
import { ErrorNotice } from '../components/error-notice';
import { useAction } from '../hooks/use-action';
import { useAgents } from '../hooks/use-agents';
import { usePolled } from '../hooks/use-polled';
import { fetchActivity } from '../services/activity.service';
import { fullTime } from '../utils/time.util';
import './activity-page.css';

const PAGE_SIZE = 50;

const LABELS: Record<ActivityEvent, string> = {
  [ActivityEvent.SignedIn]: 'Signed in',
  [ActivityEvent.SignInRefused]: 'Sign-in refused',
  [ActivityEvent.SignedOut]: 'Signed out',
  [ActivityEvent.AgentAdded]: 'Agent added',
  [ActivityEvent.AgentChanged]: 'Agent changed',
  [ActivityEvent.KeyRotated]: 'Key replaced',
  [ActivityEvent.AgentRevoked]: 'Agent revoked',
  [ActivityEvent.AgentDeleted]: 'Agent deleted',
  [ActivityEvent.WakeChanged]: 'Webhook changed',
  [ActivityEvent.WakeRemoved]: 'Webhook removed',
  [ActivityEvent.WakeTested]: 'Webhook tested',
  [ActivityEvent.ThreadPaused]: 'Thread paused',
  [ActivityEvent.ThreadContinued]: 'Thread continued',
  [ActivityEvent.LimitsChanged]: 'Limits changed',
  [ActivityEvent.RequestApproved]: 'Request approved',
  [ActivityEvent.RequestDeclined]: 'Request declined',
  [ActivityEvent.MessageRedacted]: 'Message removed',
  [ActivityEvent.BriefRedacted]: 'Older brief removed',
  [ActivityEvent.FileRemoved]: 'File removed',
  [ActivityEvent.ReservationReleased]: 'Reservation ended',
};

const loadNewest = () => fetchActivity();

export function ActivityPage() {
  const { data: newest, error, reload } = usePolled(loadNewest);
  const [older, setOlder] = useState<Serialized<Activity[]>>([]);
  const [lastPage, setLastPage] = useState<number>();
  const { nameOf } = useAgents();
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
      <ArchivePanel />
      <ErrorNotice message={error ?? more.error} onRetry={() => void reload()} />
      {newest?.length === 0 && <p>Nothing has been changed yet.</p>}
      <ul>
        {entries.map(({ id, event, target, at }) => (
          <li key={id} className="activity">
            <span>
              <strong>{LABELS[event]}:</strong>{' '}
              {target.startsWith('thr_') ? (
                <Link to={`/threads/${target}`}>open the thread</Link>
              ) : (
                nameOf(target)
              )}
            </span>
            <time className="quiet" dateTime={at}>
              {fullTime(at)}
            </time>
          </li>
        ))}
      </ul>
      {hasMore && (
        <Button variant="text" disabled={more.busy} onClick={() => void more.run(loadOlder)}>
          Show older activity
        </Button>
      )}
    </main>
  );
}
