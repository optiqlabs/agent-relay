import { Button } from '@agentrelay/ui';
import { useAction } from '../hooks/use-action';
import type { WakeStatusProps } from '../interfaces/wake-status-props.interface';
import { removeWake, testWake } from '../services/agents.service';
import { fullTime } from '../utils/time.util';
import { ErrorNotice } from './error-notice';

/** The last answer of the webhook and the last call from the agent, with a way to test both. */
export function WakeStatus({ agent, onChanged }: WakeStatusProps) {
  const { id, name, wake, lastSeenAt } = agent;
  const { busy, error, run } = useAction();
  const last = wake?.last;

  const change = (action: (agentId: string) => Promise<unknown>) =>
    run(async () => {
      await action(id);
      await onChanged();
    });

  return (
    <section className="grid gap-3 border-t pt-4" aria-label="Connection">
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
        <dt className="font-semibold">Last wake-up</dt>
        <dd>
          {last
            ? `${last.ok ? 'Accepted' : 'Refused'}, ${last.text}, ${fullTime(last.at)}`
            : 'None yet'}
        </dd>
        <dt className="font-semibold">Last call from {name}</dt>
        <dd>{lastSeenAt ? fullTime(lastSeenAt) : 'None yet. Check its connector and key.'}</dd>
      </dl>
      <p className="quiet">
        A test starts one short run in the agent’s app. When the way back works too, the last call
        changes within a few minutes.
      </p>
      <ErrorNotice message={error} />
      <div className="form-actions">
        <Button variant="ghost" disabled={busy} onClick={() => void change(removeWake)}>
          Remove webhook
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => void change(testWake)}>
          {busy ? 'Working…' : 'Send test'}
        </Button>
      </div>
    </section>
  );
}
