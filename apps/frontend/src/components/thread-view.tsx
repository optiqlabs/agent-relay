import { DeliveryStatus, ThreadStatus } from '@agentrelay/shared';
import { ArrowLeft } from '@primeicons/react/arrow-left';
import { Paperclip } from '@primeicons/react/paperclip';
import { Button } from '@primereact/ui/button';
import { AnimatePresence } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { HOLD_LABELS } from '../constants/hold-reasons';
import { ThreadPanel } from '../enums/thread-panel.enum';
import { useAction } from '../hooks/use-action';
import { useAgents } from '../hooks/use-agents';
import { useTargetMessage } from '../hooks/use-target-message';
import { useThread } from '../hooks/use-thread';
import { continueThread, pauseThread } from '../services/threads.service';
import { joinNames } from '../utils/list.util';
import { AppDrawer } from './app-drawer';
import { ErrorNotice } from './error-notice';
import { FilesSection } from './files-section';
import { MessageComposer } from './message-composer';
import { MessageItem } from './message-item';
import { StatusTag } from './status-tag';
import { ThreadDetails } from './thread-details';
import { WorkingAgent } from './working-agent';
import './thread-view.css';

const NEAR_END_PX = 500;

export function ThreadView({ threadId }: { threadId: string }) {
  const { detail, messages, hasMore, error, reload, refresh, loadOlder } = useThread(threadId);
  const [panel, setPanel] = useState<ThreadPanel>();
  const { busy, error: actionError, run } = useAction();
  const end = useRef<HTMLDivElement>(null);
  const hasScrolled = useRef(false);
  const lastSeq = messages.at(-1)?.seq;
  const target = useTargetMessage(messages, hasMore, loadOlder);
  const { nameOf } = useAgents();
  const { search } = useLocation();

  useEffect(() => {
    if (!end.current || lastSeq === undefined) return;
    // A link to one message goes there instead of to the end.
    if (target !== undefined && !hasScrolled.current) {
      hasScrolled.current = true;
      return;
    }
    // A new message does not pull the owner away from an older one.
    const isNear = end.current.getBoundingClientRect().top < window.innerHeight + NEAR_END_PX;
    if (!hasScrolled.current || isNear) end.current.scrollIntoView({ block: 'end' });
    hasScrolled.current = true;
  }, [lastSeq, target]);

  if (!detail) {
    return (
      <section className="thread">
        <ErrorNotice message={error} onRetry={() => void reload()} />
      </section>
    );
  }

  const { title, status, claims, holds, members, wakeUps, files } = detail;
  const sent = files.filter(({ seq }) => seq !== undefined);
  const isOpen = status === ThreadStatus.Open;
  const silent = wakeUps.filter((wake) => wake.status === DeliveryStatus.Flagged);

  async function change(action: (threadId: string) => Promise<void>) {
    await action(threadId);
    await reload();
  }

  return (
    <section className="thread" aria-label={title}>
      <header className="thread__header">
        <Link className="thread__back" to={{ pathname: '/', search }} aria-label="Back to the list">
          <ArrowLeft aria-hidden="true" />
        </Link>
        <div className="thread__heading">
          <h1 className="thread__title">{title}</h1>
          <p className="thread__state">
            <StatusTag status={status} />
            {holds.map(({ agentId, reason }) => (
              <span key={agentId}>
                {nameOf(agentId)} {HOLD_LABELS[reason]}
              </span>
            ))}
            {isOpen && silent.length > 0 && (
              <strong>
                {joinNames([...new Set(silent.map(({ agentId }) => nameOf(agentId)))])} did not
                answer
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
            variant="text"
            severity="secondary"
            disabled={busy}
            onClick={() => void run(() => change(isOpen ? pauseThread : continueThread))}
          >
            {isOpen ? 'Pause' : 'Continue'}
          </Button>
          <Button
            size="small"
            variant="text"
            severity="secondary"
            onClick={() => setPanel(ThreadPanel.Files)}
          >
            <Paperclip aria-hidden="true" />
            Files{sent.length > 0 && ` (${sent.length})`}
          </Button>
          <Button
            size="small"
            variant="text"
            severity="secondary"
            onClick={() => setPanel(ThreadPanel.Details)}
          >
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
          <AnimatePresence initial={false}>
            {messages.map((message) => (
              <MessageItem
                key={message.seq}
                threadId={threadId}
                message={message}
                members={members}
                isTarget={message.seq === target}
                canDecide={status !== ThreadStatus.Done}
                onDecided={reload}
                onRemoved={refresh}
              />
            ))}
            {claims.map((claim) => (
              <WorkingAgent key={claim.agentId} claim={claim} />
            ))}
          </AnimatePresence>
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
          files={files.filter(({ from, seq }) => from === 'owner' && seq === undefined)}
          paused={status === ThreadStatus.Paused}
          onChanged={reload}
        />
      )}
      <AnimatePresence>
        {panel === ThreadPanel.Details && (
          <ThreadDetails
            key="details"
            detail={detail}
            onChanged={reload}
            onClose={() => setPanel(undefined)}
          />
        )}
        {panel === ThreadPanel.Files && (
          <AppDrawer key="files" title="Files in this thread" onClose={() => setPanel(undefined)}>
            {files.length === 0 && (
              <p className="quiet">
                No files yet. Choose Add files under your message, or ask an agent to send one.
              </p>
            )}
            <FilesSection files={files} onChanged={refresh} />
          </AppDrawer>
        )}
      </AnimatePresence>
    </section>
  );
}
