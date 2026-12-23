import { AgentKind } from '@agentrelay/shared';
import { Button } from '@primereact/ui/button';
import { InputText } from '@primereact/ui/inputtext';
import { useState, type SyntheticEvent, type ChangeEvent } from 'react';
import { useAction } from '../hooks/use-action';
import type { WakeFormProps } from '../interfaces/wake-form-props.interface';
import { saveWake } from '../services/agents.service';
import { toHeaderDrafts, toWakeDraft } from '../utils/wake-draft.util';
import { CheckField } from './check-field';
import { ErrorNotice } from './error-notice';
import { Field } from './field';
import { HeaderFields } from './header-fields';

/** Where and with which keys an agent is woken. Saved keys are never shown. */
export function WakeForm({ agent, onSaved }: WakeFormProps) {
  const { id, kind, wake } = agent;
  const [url, setUrl] = useState(wake?.url ?? '');
  const [secret, setSecret] = useState('');
  const [usesKey, setUsesKey] = useState(wake?.hasSecret ?? true);
  const [headers, setHeaders] = useState(() => toHeaderDrafts(wake?.headers));
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  const isClaude = kind === AgentKind.Claude;
  const hasKey = wake?.hasSecret ?? false;

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    void run(async () => {
      setSaved(false);
      await saveWake(id, toWakeDraft({ url, secret, usesKey, headers }));
      setSecret('');
      setHeaders(toHeaderDrafts(headers.map(({ name }) => name.trim())));
      await onSaved();
      setSaved(true);
    });
  }

  return (
    <form className="form" onSubmit={onSubmit}>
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
      <CheckField
        label="Send a key as “Authorization: Bearer”"
        checked={usesKey}
        onChange={setUsesKey}
      />
      {usesKey && (
        <Field id="wake-secret" label={isClaude ? 'Token of the task' : 'Key of the webhook'}>
          <InputText
            id="wake-secret"
            type="password"
            required={!hasKey}
            autoComplete="off"
            placeholder={hasKey ? 'Saved. Type to replace' : ''}
            value={secret}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setSecret(event.currentTarget.value)
            }
          />
        </Field>
      )}
      <HeaderFields headers={headers} onChange={setHeaders} />
      <ErrorNotice message={error} />
      <div className="form__actions">
        {saved && <p role="status">Saved.</p>}
        <Button type="submit" disabled={busy}>
          Save webhook
        </Button>
      </div>
    </form>
  );
}
