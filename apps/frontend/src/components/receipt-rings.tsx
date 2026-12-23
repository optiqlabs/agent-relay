import { ReceiptStatus } from '@agentrelay/shared';
import { useAgents } from '../hooks/use-agents';
import type { ReceiptRingsProps } from '../interfaces/receipt-rings-props.interface';
import './receipt-rings.css';

const LABELS: Record<ReceiptStatus, string> = {
  [ReceiptStatus.Sent]: 'has not read this',
  [ReceiptStatus.Read]: 'has read this',
  [ReceiptStatus.Acked]: 'has handled this',
};

/**
 * The two rings of the logo as a receipt: the sender's ring alone when sent, both rings when read,
 * and both filled when the recipient acknowledged.
 */
export function ReceiptRings({ agentId, status }: ReceiptRingsProps) {
  return (
    <span className="receipt" data-status={status}>
      <svg className="receipt__rings" viewBox="0 0 26 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" />
        <circle className="receipt__second" cx="18" cy="8" r="6.5" />
      </svg>
      {useAgents().nameOf(agentId)} {LABELS[status]}
    </span>
  );
}
