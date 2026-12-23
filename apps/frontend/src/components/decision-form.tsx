import { Button } from '@primereact/ui/button';
import { InputText } from '@primereact/ui/inputtext';
import { useId, useState, type ChangeEvent } from 'react';
import { useAction } from '../hooks/use-action';
import type { DecisionFormProps } from '../interfaces/decision-form-props.interface';
import { decide } from '../services/threads.service';
import { ErrorNotice } from './error-notice';
import { Field } from './field';
import './decision-form.css';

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
    <div className="decision">
      <p>
        <strong>{agent} needs your decision</strong> and stops until you answer.
      </p>
      <Field id={id} label="Note (optional)">
        <InputText
          id={id}
          maxLength={2000}
          value={note}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setNote(event.currentTarget.value)}
        />
      </Field>
      <ErrorNotice message={error} />
      <div className="decision__actions">
        <Button disabled={busy} onClick={() => void answer(true)}>
          Approve
        </Button>
        <Button variant="outlined" disabled={busy} onClick={() => void answer(false)}>
          Decline
        </Button>
      </div>
    </div>
  );
}
