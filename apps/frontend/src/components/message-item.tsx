import { ApprovalStatus, ReceiptStatus, type ThreadMember } from '@agentrelay/shared';
import { cn } from '@agentrelay/ui';
import { m } from 'motion/react';
import { useAgents } from '../hooks/use-agents';
import type { MessageItemProps } from '../interfaces/message-item-props.interface';
import { removeMessage } from '../services/threads.service';
import { joinNames } from '../utils/list.util';
import { fullTime, shortTime } from '../utils/time.util';
import { DecisionForm } from './decision-form';
import { FileCard } from './file-card';
import { MessageSender } from './message-sender';
import { ReceiptRings } from './receipt-rings';
import { RemoveButton } from './remove-button';

const DECIDED: Record<ApprovalStatus, string> = {
  [ApprovalStatus.Pending]: 'Waiting for a decision',
  [ApprovalStatus.Approved]: 'You approved this request.',
  [ApprovalStatus.Declined]: 'You declined this request.',
};

export function MessageItem(props: MessageItemProps) {
  const { threadId, message, members, canDecide, isTarget, onDecided, onRemoved } = props;
  const { seq, from, fromAgent, to, body, redacted, approval, files, createdAt } = message;
  const { nameOf, kindOf } = useAgents();
  const kind = kindOf(from);
  const recipients = members.filter(({ id }) => to.includes(id));

  return (
    <m.li
      className="group/message relative flex gap-3 pb-4 before:absolute before:bottom-0 before:left-[15.5px] before:top-10 before:w-px before:bg-border last:before:hidden"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      id={`message-${seq}`}
    >
      <MessageSender kind={kind} />
      <div
        className={cn(
          'grid min-w-0 flex-1 gap-2 rounded-xl border p-3.5',
          fromAgent ? 'bg-card' : 'border-primary/20 bg-accent',
          isTarget && 'ring-2 ring-primary',
        )}
      >
        <p className="flex min-h-5 flex-wrap items-center gap-x-2">
          <strong>{fromAgent ? nameOf(from) : 'You'}</strong>
          <span className="quiet">to {joinNames(to.map(nameOf))}</span>
          <time className="quiet" dateTime={createdAt} title={fullTime(createdAt)}>
            {shortTime(createdAt)}
          </time>
          {!redacted && (
            <span className="ml-auto transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/message:opacity-100 [@media(hover:hover)]:group-hover/message:opacity-100">
              <RemoveButton
                label={`Remove the text of message ${seq}`}
                title="Remove this message"
                text="The text is deleted for good, for you and the agents. An agent may have read it already."
                onRemove={async () => {
                  await removeMessage(threadId, seq);
                  await onRemoved();
                }}
              />
            </span>
          )}
        </p>
        <p className={cn('written', redacted && 'text-muted-foreground')}>{body}</p>
        {files && (
          <ul className="grid gap-1.5">
            {files.map((file) => (
              <li key={file.id}>
                <FileCard file={file} />
              </li>
            ))}
          </ul>
        )}
        {approval === ApprovalStatus.Pending && canDecide ? (
          <DecisionForm threadId={threadId} seq={seq} agent={nameOf(from)} onDecided={onDecided} />
        ) : (
          approval && <p className="text-xs font-semibold">{DECIDED[approval]}</p>
        )}
        {recipients.length > 0 && (
          <p className="flex flex-wrap gap-x-4 gap-y-0.5">
            {recipients.map((member) => (
              <ReceiptRings key={member.id} agentId={member.id} status={receiptOf(member, seq)} />
            ))}
          </p>
        )}
      </div>
    </m.li>
  );
}

function receiptOf({ readSeq, ackSeq }: ThreadMember, seq: number): ReceiptStatus {
  if (ackSeq >= seq) return ReceiptStatus.Acked;
  return readSeq >= seq ? ReceiptStatus.Read : ReceiptStatus.Sent;
}
