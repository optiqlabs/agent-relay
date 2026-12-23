import { Button } from '@primereact/ui/button';
import { InputText } from '@primereact/ui/inputtext';
import { Textarea } from '@primereact/ui/textarea';
import { useRef, useState, type SyntheticEvent, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAction } from '../hooks/use-action';
import type { NewThreadDialogProps } from '../interfaces/new-thread-dialog-props.interface';
import { openThread, sendMessage } from '../services/threads.service';
import { AppDialog } from './app-dialog';
import { ErrorNotice } from './error-notice';
import { Field } from './field';
import { NameChecks } from './name-checks';

export function NewThreadDialog({ agents, onClose }: NewThreadDialogProps) {
  const names = agents.filter(({ revoked }) => !revoked).map(({ id }) => id);
  const [title, setTitle] = useState('');
  const [goal, setGoal] = useState('');
  const [members, setMembers] = useState(names);
  const [body, setBody] = useState('');
  const [first, setFirst] = useState(names.slice(0, 1));
  const { busy, error, run } = useAction();
  const navigate = useNavigate();
  // Kept when sending the first message fails, so that trying again does not open a second thread.
  const opened = useRef<string>(undefined);

  async function submit() {
    opened.current ??= (await openThread({ title, goal, members })).threadId;
    const to = first.filter((name) => members.includes(name));
    await sendMessage(opened.current, {
      body,
      to,
      action: true,
      idempotencyKey: 'first',
    });
    onClose();
    await navigate(`/threads/${opened.current}`);
  }

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    void run(submit);
  }

  if (names.length === 0) {
    return (
      <AppDialog title="New thread" onClose={onClose}>
        <p>
          A thread needs an agent. <Link to="/agents">Add your first agent</Link>.
        </p>
      </AppDialog>
    );
  }

  return (
    <AppDialog title="New thread" onClose={onClose}>
      <form className="form" onSubmit={onSubmit}>
        <Field id="thread-title" label="Title">
          <InputText
            id="thread-title"
            required
            maxLength={200}
            data-autofocus
            value={title}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setTitle(event.currentTarget.value)}
          />
        </Field>
        <Field
          id="thread-goal"
          label="Goal and key facts"
          hint="Agents read this every time. It is kept as the brief, and they update it."
        >
          <Textarea
            id="thread-goal"
            required
            rows={4}
            maxLength={4000}
            value={goal}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
              setGoal(event.currentTarget.value)
            }
          />
        </Field>
        <NameChecks legend="Members" names={names} selected={members} onChange={setMembers} />
        <Field id="thread-body" label="First message">
          <Textarea
            id="thread-body"
            required
            rows={3}
            maxLength={20000}
            value={body}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
              setBody(event.currentTarget.value)
            }
          />
        </Field>
        <NameChecks
          legend="Who starts"
          names={members}
          selected={first.filter((name) => members.includes(name))}
          onChange={setFirst}
        />
        <ErrorNotice message={error} />
        <div className="form__actions">
          <Button type="button" variant="text" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy || !first.some((name) => members.includes(name))}>
            Start thread
          </Button>
        </div>
      </form>
    </AppDialog>
  );
}
