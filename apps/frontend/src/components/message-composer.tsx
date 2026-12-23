import { Button } from '@primereact/ui/button';
import { Textarea } from '@primereact/ui/textarea';
import { useState, type SyntheticEvent, type ChangeEvent } from 'react';
import { useAction } from '../hooks/use-action';
import type { MessageComposerProps } from '../interfaces/message-composer-props.interface';
import { sendMessage } from '../services/threads.service';
import { Attachments } from './attachments';
import { CheckField } from './check-field';
import { ErrorNotice } from './error-notice';
import { NameChecks } from './name-checks';
import './message-composer.css';

export function MessageComposer({
  threadId,
  members,
  files,
  paused,
  onChanged,
}: MessageComposerProps) {
  const [body, setBody] = useState('');
  const [to, setTo] = useState(members);
  const [action, setAction] = useState(true);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const { busy, error, run } = useAction();

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    void run(async () => {
      await sendMessage(threadId, { body, to, action, idempotencyKey });
      setBody('');
      setIdempotencyKey(crypto.randomUUID());
      await onChanged();
    });
  }

  return (
    <form className="composer" onSubmit={onSubmit}>
      <Textarea
        aria-label="Message"
        placeholder="Write to your agents"
        required
        rows={1}
        autoResize
        maxLength={20000}
        value={body}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setBody(event.currentTarget.value)}
      />
      <ErrorNotice message={error} />
      <div className="composer__options">
        <NameChecks legend="To" agentIds={members} selected={to} onChange={setTo} />
      </div>
      <div className="composer__options">
        <Attachments threadId={threadId} files={files} onChanged={onChanged} />
        <CheckField label="Wake them to act on it" checked={action} onChange={setAction} />
        <Button type="submit" size="small" disabled={busy || !body.trim() || to.length === 0}>
          Send
        </Button>
      </div>
      {paused && (
        <p className="quiet">This thread is paused. Nobody is woken until you continue it.</p>
      )}
    </form>
  );
}
