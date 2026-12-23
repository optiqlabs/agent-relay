import { ThreadStatus, type InboxThread, type Serialized } from '@agentrelay/shared';
import { Badge, cn } from '@agentrelay/ui';
import { TriangleAlert } from 'lucide-react';
import { m } from 'motion/react';
import { NavLink } from 'react-router';
import { useAgents } from '../hooks/use-agents';
import { joinNames } from '../utils/list.util';
import { shortTime } from '../utils/time.util';
import { AgentLogo } from './agent-logo';
import { StatusTag } from './status-tag';

export function ThreadListItem({ thread }: { thread: Serialized<InboxThread> }) {
  const { threadId, title, status, unread, updatedAt, lastMessage, members } = thread;
  const { agents = [], nameOf } = useAgents();
  const { approvals, silent, waitingFor } = thread;

  return (
    <m.li layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <NavLink
        to={`/threads/${threadId}`}
        className={({ isActive }) =>
          cn(
            'block rounded-xl border bg-card p-3.5 transition-colors',
            isActive ? 'border-primary bg-accent' : 'hover:border-input hover:bg-muted/60',
          )
        }
      >
        <span className="flex items-start gap-2">
          {unread > 0 && (
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden />
          )}
          <span
            className={cn(
              'line-clamp-2 min-w-0 flex-1 [overflow-wrap:anywhere]',
              unread > 0 ? 'font-bold' : 'font-medium',
            )}
          >
            {title}
          </span>
          <time dateTime={updatedAt} className="quiet shrink-0 pt-0.5 tabular-nums">
            {shortTime(updatedAt)}
          </time>
        </span>
        <span className="quiet mt-1 block truncate">
          {lastMessage
            ? `${lastMessage.from === 'owner' ? 'You' : nameOf(lastMessage.from)}: ${lastMessage.snippet}`
            : joinNames(members.map(nameOf))}
        </span>
        <span className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <span className="flex gap-1.5">
            {agents
              .filter(({ id }) => members.includes(id))
              .map(({ id, kind, name }) => (
                <span key={id} title={name}>
                  <AgentLogo kind={kind} />
                </span>
              ))}
          </span>
          {status !== ThreadStatus.Open && <StatusTag status={status} />}
          {approvals > 0 && <Badge variant="strong">Needs your decision</Badge>}
          {unread > 0 && <Badge variant="outline">{unread} new</Badge>}
          {silent.length > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium">
              <TriangleAlert className="size-3.5" aria-hidden />
              {joinNames(silent.map(nameOf))} did not answer
            </span>
          )}
          {waitingFor.length > 0 && (
            <span className="quiet">Waiting for {joinNames(waitingFor.map(nameOf))}</span>
          )}
        </span>
      </NavLink>
    </m.li>
  );
}
