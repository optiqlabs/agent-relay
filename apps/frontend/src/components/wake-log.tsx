import { DeliveryStatus, type Serialized, type WakeUp } from '@agentrelay/shared';
import { useAgents } from '../hooks/use-agents';
import { fullTime } from '../utils/time.util';

const LABELS: Record<DeliveryStatus, string> = {
  [DeliveryStatus.Outstanding]: 'waiting for an answer',
  [DeliveryStatus.Flagged]: 'no answer',
  [DeliveryStatus.Closed]: 'closed',
};

/** When each agent was woken, and what its app answered. */
export function WakeLog({ wakeUps }: { wakeUps: Serialized<WakeUp[]> }) {
  const { nameOf } = useAgents();
  return (
    <section className="grid gap-3">
      <h2 className="font-bold tracking-tight">Wake-ups</h2>
      {wakeUps.length === 0 && <p className="quiet">No agent was woken yet.</p>}
      <ul>
        {wakeUps.map(({ id, agentId, seq, status, attempts, lastAttemptAt, lastResult }) => (
          <li key={id} className="border-t py-2.5">
            <strong>
              {nameOf(agentId)} for message {seq}: {LABELS[status]}
            </strong>
            <p className="quiet">
              {fullTime(lastAttemptAt)}, {attempts === 1 ? 'sent once' : `sent ${attempts} times`},{' '}
              {lastResult ?? 'no result yet'}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
