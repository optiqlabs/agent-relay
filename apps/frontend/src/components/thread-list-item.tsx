import { ThreadStatus, type InboxThread, type Serialized } from '@agentrelay/shared';
import { ExclamationTriangle } from '@primeicons/react/exclamation-triangle';
import { m } from 'motion/react';
import { NavLink } from 'react-router';
import { useAgents } from '../hooks/use-agents';
import { joinNames } from '../utils/list.util';
import { shortTime } from '../utils/time.util';
import { AgentLogo } from './agent-logo';
import { StatusTag } from './status-tag';
import './thread-list-item.css';

export function ThreadListItem({ thread }: { thread: Serialized<InboxThread> }) {
  const { threadId, title, status, unread, updatedAt, lastMessage, members } = thread;
  const { agents = [], nameOf } = useAgents();
  const { approvals, silent, waitingFor } = thread;

  return (
    <m.li layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <NavLink
        to={`/threads/${threadId}`}
        className={({ isActive }) => (isActive ? 'thread-item is-active' : 'thread-item')}
        data-unread={unread > 0}
      >
        <span className="thread-item__top">
          <span className="thread-item__title">{title}</span>
          <span className="thread-item__members">
            {agents
              .filter(({ id }) => members.includes(id))
              .map(({ id, kind, name }) => (
                <span key={id} title={name}>
                  <AgentLogo kind={kind} />
                </span>
              ))}
          </span>
          <time className="thread-item__time" dateTime={updatedAt}>
            {shortTime(updatedAt)}
          </time>
        </span>
        <span className="thread-item__snippet">
          {lastMessage
            ? `${lastMessage.from === 'owner' ? 'You' : nameOf(lastMessage.from)}: ${lastMessage.snippet}`
            : joinNames(members.map(nameOf))}
        </span>
        <span className="thread-item__state">
          {status !== ThreadStatus.Open && <StatusTag status={status} />}
          {approvals > 0 && <strong className="thread-item__decision">Needs your decision</strong>}
          {silent.length > 0 && (
            <strong className="thread-item__alert">
              <ExclamationTriangle aria-hidden="true" />
              {joinNames(silent.map(nameOf))} did not answer
            </strong>
          )}
          {waitingFor.length > 0 && <span>Waiting for {joinNames(waitingFor.map(nameOf))}</span>}
          {unread > 0 && <span className="thread-item__count">{unread} new</span>}
        </span>
      </NavLink>
    </m.li>
  );
}
