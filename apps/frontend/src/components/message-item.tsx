import { ApprovalStatus, ReceiptStatus, type ThreadMember } from '@agentrelay/shared';
import type { MessageItemProps } from '../interfaces/message-item-props.interface';
import { removeMessage } from '../services/threads.service';
import { joinNames } from '../utils/list.util';
import { fullTime, shortTime } from '../utils/time.util';
import { DecisionForm } from './decision-form';
import { FileLink } from './file-link';
import { ReceiptRings } from './receipt-rings';
import { RemoveButton } from './remove-button';
import './message-item.css';

const DECIDED: Record<ApprovalStatus, string> = {
  [ApprovalStatus.Pending]: 'Waiting for a decision',
  [ApprovalStatus.Approved]: 'You approved this request.',
  [ApprovalStatus.Declined]: 'You declined this request.',
};

export function MessageItem(props: MessageItemProps) {
  const { threadId, message, members, canDecide, onDecided, onRemoved } = props;
  const { seq, from, fromAgent, to, body, redacted, approval, files, createdAt } = message;
  const recipients = members.filter(({ id }) => to.includes(id));

  return (
    <li className="message" data-from={fromAgent ? 'agent' : 'owner'} id={`message-${seq}`}>
      <p className="message__head">
        <strong>{fromAgent ? from : 'You'}</strong>
        <span className="quiet">to {joinNames(to.map((id) => (id === 'owner' ? 'you' : id)))}</span>
        <time className="quiet" dateTime={createdAt} title={fullTime(createdAt)}>
          {shortTime(createdAt)}
        </time>
        {!redacted && (
          <RemoveButton
            label={`Remove the text of message ${seq}`}
            title="Remove this message"
            text="The text is deleted for good, for you and the agents. An agent may have read it already."
            onRemove={async () => {
              await removeMessage(threadId, seq);
              await onRemoved();
            }}
          />
        )}
      </p>
      <p className={`message__body pre${redacted ? ' quiet' : ''}`}>{body}</p>
      {files && (
        <ul>
          {files.map((file) => (
            <li key={file.id}>
              <FileLink file={file} />
            </li>
          ))}
        </ul>
      )}
      {approval === ApprovalStatus.Pending && canDecide ? (
        <DecisionForm threadId={threadId} seq={seq} agent={from} onDecided={onDecided} />
      ) : (
        approval && <p className="message__decided">{DECIDED[approval]}</p>
      )}
      {recipients.length > 0 && (
        <p className="message__receipts">
          {recipients.map((member) => (
            <ReceiptRings key={member.id} name={member.id} status={receiptOf(member, seq)} />
          ))}
        </p>
      )}
    </li>
  );
}

function receiptOf({ readSeq, ackSeq }: ThreadMember, seq: number): ReceiptStatus {
  if (ackSeq >= seq) return ReceiptStatus.Acked;
  return readSeq >= seq ? ReceiptStatus.Read : ReceiptStatus.Sent;
}
