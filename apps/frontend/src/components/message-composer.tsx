import { Button, Textarea } from '@agentrelay/ui';
import { useState, type SyntheticEvent, type ChangeEvent } from 'react';
import { useAction } from '../hooks/use-action';
import { useAutoHeight } from '../hooks/use-auto-height';
import type { MessageComposerProps } from '../interfaces/message-composer-props.interface';
import { sendMessage } from '../services/threads.service';
import { Attachments } from './attachments';
import { CheckField } from './check-field';
import { ErrorNotice } from './error-notice';
import { NameChecks } from './name-checks';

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
  const field = useAutoHeight(body);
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
    <div className="shrink-0 px-4 pb-4 sm:px-6">
      <form
        className="mx-auto grid w-full max-w-4xl gap-2 rounded-xl border bg-card p-3 shadow-control transition-colors focus-within:border-primary"
        onSubmit={onSubmit}
      >
        <Textarea
          aria-label="Message"
          placeholder="Write to your agents"
          required
          rows={1}
          ref={field}
          className="scrollbar-none max-h-[40vh] border-0 p-1 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
          maxLength={20000}
          value={body}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setBody(event.currentTarget.value)}
        />
        <ErrorNotice message={error} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <NameChecks legend="To" agentIds={members} selected={to} onChange={setTo} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <Attachments threadId={threadId} files={files} onChanged={onChanged} />
          <CheckField label="Wake them to act on it" checked={action} onChange={setAction} />
          <Button
            type="submit"
            size="sm"
            className="ml-auto"
            disabled={busy || !body.trim() || to.length === 0}
          >
            Send
          </Button>
        </div>
        {paused && (
          <p className="quiet">This thread is paused. Nobody is woken until you continue it.</p>
        )}
      </form>
    </div>
  );
}
