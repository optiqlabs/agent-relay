import { Button, Input } from '@agentrelay/ui';
import { useId, useState, type ChangeEvent } from 'react';
import { useAction } from '../hooks/use-action';
import type { DecisionFormProps } from '../interfaces/decision-form-props.interface';
import { decide } from '../services/threads.service';
import { ErrorNotice } from './error-notice';
import { Field } from './field';

export function DecisionForm({ threadId, seq, agent, onDecided }: DecisionFormProps) {
  const id = useId();
  const [note, setNote] = useState('');
  const { busy, error, run } = useAction();

  const answer = (approved: boolean) =>
    run(async () => {
      await decide(threadId, seq, approved, note);
      await onDecided();
    });

  return (
    <div className="my-1 grid gap-3 rounded-xl border border-primary bg-accent p-3.5">
      <p>
        <strong>{agent} needs your decision</strong> and stops until you answer.
      </p>
      <Field id={id} label="Note (optional)">
        <Input
          id={id}
          maxLength={2000}
          value={note}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setNote(event.currentTarget.value)}
        />
      </Field>
      <ErrorNotice message={error} />
      <div className="flex gap-2">
        <Button disabled={busy} onClick={() => void answer(true)}>
          Approve
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => void answer(false)}>
          Decline
        </Button>
      </div>
    </div>
  );
}
