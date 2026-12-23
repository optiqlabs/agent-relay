import { Button } from '@primereact/ui/button';
import { useAction } from '../hooks/use-action';
import type { WakeStatusProps } from '../interfaces/wake-status-props.interface';
import { removeWake, testWake } from '../services/agents.service';
import { fullTime } from '../utils/time.util';
import { ErrorNotice } from './error-notice';
import './wake-status.css';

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
    <section className="wake-status" aria-label="Connection">
      <dl>
        <dt>Last wake-up</dt>
        <dd>
          {last
            ? `${last.ok ? 'Accepted' : 'Refused'}, ${last.text}, ${fullTime(last.at)}`
            : 'None yet'}
        </dd>
        <dt>Last call from {name}</dt>
        <dd>{lastSeenAt ? fullTime(lastSeenAt) : 'None yet. Check its connector and key.'}</dd>
      </dl>
      <p className="quiet">
        A test starts one short run in the agent’s app. When the way back works too, the last call
        changes within a few minutes.
      </p>
      <ErrorNotice message={error} />
      <div className="form__actions">
        <Button variant="text" disabled={busy} onClick={() => void change(removeWake)}>
          Remove webhook
        </Button>
        <Button variant="outlined" disabled={busy} onClick={() => void change(testWake)}>
          {busy ? 'Working…' : 'Send test'}
        </Button>
      </div>
    </section>
  );
}
