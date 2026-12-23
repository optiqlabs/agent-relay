import { DeliveryStatus, ThreadStatus } from '@agentrelay/shared';
import { ArrowLeft } from '@primeicons/react/arrow-left';
import { Button } from '@primereact/ui/button';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAction } from '../hooks/use-action';
import { useThread } from '../hooks/use-thread';
import { continueThread, pauseThread } from '../services/threads.service';
import { joinNames } from '../utils/list.util';
import { shortTime } from '../utils/time.util';
import { ErrorNotice } from './error-notice';
import { MessageComposer } from './message-composer';
import { MessageItem } from './message-item';
import { StatusTag } from './status-tag';
import { ThreadDetails } from './thread-details';
import './thread-view.css';

const NEAR_END_PX = 500;

export function ThreadView({ threadId }: { threadId: string }) {
  const { detail, messages, hasMore, error, reload, refresh, loadOlder } = useThread(threadId);
  const [showDetails, setShowDetails] = useState(false);
  const { busy, error: actionError, run } = useAction();
  const end = useRef<HTMLDivElement>(null);
  const hasScrolled = useRef(false);
  const lastSeq = messages.at(-1)?.seq;

  useEffect(() => {
    if (!end.current || lastSeq === undefined) return;
    // A new message does not pull the owner away from an older one.
    const isNear = end.current.getBoundingClientRect().top < window.innerHeight + NEAR_END_PX;
    if (!hasScrolled.current || isNear) end.current.scrollIntoView({ block: 'end' });
    hasScrolled.current = true;
  }, [lastSeq]);

  if (!detail) {
    return (
      <section className="thread">
        <ErrorNotice message={error} onRetry={() => void reload()} />
      </section>
    );
  }

  const { title, status, claim, members, wakeUps } = detail;
  const isOpen = status === ThreadStatus.Open;
  const silent = wakeUps.filter((wake) => wake.status === DeliveryStatus.Flagged);

  async function change(action: (threadId: string) => Promise<void>) {
    await action(threadId);
    await reload();
  }

  return (
    <section className="thread" aria-label={title}>
      <header className="thread__header">
        <Link className="thread__back" to="/" aria-label="Back to all threads">
          <ArrowLeft aria-hidden="true" />
        </Link>
        <div className="thread__heading">
          <h1 className="thread__title">{title}</h1>
          <p className="thread__state">
            <StatusTag status={status} />
            {claim && (
              <span>
                {claim.agentId} is working, until {shortTime(claim.until)} at the latest
              </span>
            )}
            {isOpen && silent.length > 0 && (
              <strong>
                {joinNames([...new Set(silent.map(({ agentId }) => agentId))])} did not answer
              </strong>
            )}
          </p>
        </div>
        <div className="thread__actions">
          {isOpen && silent.length > 0 && (
            <Button
              size="small"
              disabled={busy}
              onClick={() => void run(() => change(continueThread))}
            >
              Wake again
            </Button>
          )}
          <Button
            size="small"
            variant="outlined"
            disabled={busy}
            onClick={() => void run(() => change(isOpen ? pauseThread : continueThread))}
          >
            {isOpen ? 'Pause' : 'Continue'}
          </Button>
          <Button size="small" variant="outlined" onClick={() => setShowDetails(true)}>
            Details
          </Button>
        </div>
      </header>

      <div className="thread__messages">
        <ErrorNotice message={error ?? actionError} />
        {hasMore && (
          <Button variant="text" disabled={busy} onClick={() => void run(loadOlder)}>
            Show older messages
          </Button>
        )}
        {messages.length === 0 && <p className="quiet">No messages yet.</p>}
        <ol className="thread__list">
          {messages.map((message) => (
            <MessageItem
              key={message.seq}
              threadId={threadId}
              message={message}
              members={members}
              canDecide={status !== ThreadStatus.Done}
              onDecided={reload}
              onRemoved={refresh}
            />
          ))}
        </ol>
        <div ref={end} className="thread__end" />
      </div>

      {status === ThreadStatus.Done ? (
        <p className="thread__closed quiet">
          This thread is finished. Continue it to send another message.
        </p>
      ) : (
        <MessageComposer
          threadId={threadId}
          members={members.map(({ id }) => id)}
          files={detail.files.filter(({ from, seq }) => from === 'owner' && seq === undefined)}
          paused={status === ThreadStatus.Paused}
          onChanged={reload}
        />
      )}
      {showDetails && (
        <ThreadDetails
          detail={detail}
          onChanged={reload}
          onRemoved={refresh}
          onClose={() => setShowDetails(false)}
        />
      )}
    </section>
  );
}
