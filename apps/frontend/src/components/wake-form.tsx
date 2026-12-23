import { AgentKind } from '@agentrelay/shared';
import { Button } from '@primereact/ui/button';
import { InputText } from '@primereact/ui/inputtext';
import { useState, type SyntheticEvent, type ChangeEvent } from 'react';
import { useAction } from '../hooks/use-action';
import type { WakeFormProps } from '../interfaces/wake-form-props.interface';
import { saveWake } from '../services/agents.service';
import { ErrorNotice } from './error-notice';
import { Field } from './field';

export function WakeForm({ agent, onSaved }: WakeFormProps) {
  const [url, setUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  const isClaude = agent.kind === AgentKind.Claude;

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    void run(async () => {
      await saveWake(agent.id, url.trim(), secret.trim());
      setSecret('');
      setSaved(true);
      await onSaved();
    });
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      {agent.canBeWoken && !saved && (
        <p className="quiet">
          It can be woken already. Saving replaces the address and the secret.
        </p>
      )}
      <Field id="wake-url" label={isClaude ? 'Fire URL of the task' : 'URL of the webhook'}>
        <InputText
          id="wake-url"
          type="url"
          required
          pattern="https://.*"
          placeholder="https://"
          value={url}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setUrl(event.currentTarget.value)}
        />
      </Field>
      <Field id="wake-secret" label={isClaude ? 'Token of the task' : 'Key of the webhook'}>
        <InputText
          id="wake-secret"
          type="password"
          required
          autoComplete="off"
          value={secret}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setSecret(event.currentTarget.value)}
        />
      </Field>
      <ErrorNotice message={error} />
      {saved && <p role="status">Saved. {agent.id} can be woken.</p>}
      <div className="form__actions">
        <Button type="submit" disabled={busy}>
          Save
        </Button>
      </div>
    </form>
  );
}
