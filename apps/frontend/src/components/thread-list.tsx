import type { InboxThread, Serialized } from '@agentrelay/shared';
import { Button, EmptyState } from '@agentrelay/ui';
import { Inbox } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useCallback, useState } from 'react';
import { EMPTY_INBOX } from '../constants/inbox-filters';
import { useAction } from '../hooks/use-action';
import { usePolled } from '../hooks/use-polled';
import type { ThreadListProps } from '../interfaces/thread-list-props.interface';
import { fetchInbox } from '../services/threads.service';
import { ErrorNotice } from './error-notice';
import { ThreadListItem } from './thread-list-item';

const REFRESH_MS = 10_000;

export function ThreadList({ filter, agent }: ThreadListProps) {
  const load = useCallback(() => fetchInbox(filter, agent), [filter, agent]);
  const { data, error, reload } = usePolled(load, REFRESH_MS);
  const [older, setOlder] = useState<{
    threads: Serialized<InboxThread>[];
    hasMore: boolean;
  }>();
  const more = useAction();

  const newest = data?.threads ?? [];
  const shown = new Set(newest.map((thread) => thread.threadId));
  const threads = [...newest, ...(older?.threads ?? []).filter((t) => !shown.has(t.threadId))];
  const hasMore = older?.hasMore ?? data?.hasMore ?? false;

  async function loadOlder() {
    const page = await fetchInbox(filter, agent, threads.at(-1)?.updatedAt);
    setOlder({
      threads: [...(older?.threads ?? []), ...page.threads],
      hasMore: page.hasMore,
    });
  }

  return (
    <div className="grid grid-cols-1 gap-3 p-4">
      <ErrorNotice message={error ?? more.error} onRetry={() => void reload()} />
      {data && threads.length === 0 && <EmptyState icon={<Inbox />} title={EMPTY_INBOX[filter]} />}
      <ul className="grid grid-cols-1 gap-2">
        <AnimatePresence initial={false}>
          {threads.map((thread) => (
            <ThreadListItem key={thread.threadId} thread={thread} />
          ))}
        </AnimatePresence>
      </ul>
      {hasMore && (
        <Button variant="ghost" disabled={more.busy} onClick={() => void more.run(loadOlder)}>
          Show older threads
        </Button>
      )}
    </div>
  );
}
