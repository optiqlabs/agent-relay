import { ReceiptStatus } from '@agentrelay/shared';
import { useAgents } from '../hooks/use-agents';
import type { ReceiptRingsProps } from '../interfaces/receipt-rings-props.interface';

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
    <span
      className="group/receipt inline-flex items-center gap-1.5 text-xs text-muted-foreground"
      data-status={status}
    >
      <svg
        className="h-3 w-5 shrink-0 fill-none stroke-primary stroke-2 transition-colors group-data-[status=acked]/receipt:fill-primary/35"
        viewBox="0 0 26 16"
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="6.5" />
        <circle
          className="group-data-[status=sent]/receipt:stroke-input group-data-[status=sent]/receipt:[stroke-dasharray:2_2]"
          cx="18"
          cy="8"
          r="6.5"
        />
      </svg>
      {useAgents().nameOf(agentId)} {LABELS[status]}
    </span>
  );
}
