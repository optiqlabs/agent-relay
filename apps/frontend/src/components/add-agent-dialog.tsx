import { AgentKind } from '@agentrelay/shared';
import { Button } from '@primereact/ui/button';
import { InputText } from '@primereact/ui/inputtext';
import { useState, type SyntheticEvent, type ChangeEvent } from 'react';
import { AGENT_KIND_LABELS } from '../constants/agent-kinds';
import { useAction } from '../hooks/use-action';
import type { AddAgentDialogProps } from '../interfaces/add-agent-dialog-props.interface';
import { addAgent } from '../services/agents.service';
import { AppDialog } from './app-dialog';
import { ErrorNotice } from './error-notice';
import { Field } from './field';
import { SelectField } from './select-field';

const KINDS = Object.values(AgentKind).map((value) => ({
  value,
  label: AGENT_KIND_LABELS[value],
}));

export function AddAgentDialog({ onAdded, onClose }: AddAgentDialogProps) {
  const [kind, setKind] = useState(AgentKind.Claude);
  const [name, setName] = useState('');
  const { busy, error, run } = useAction();

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    void run(async () => onAdded(await addAgent(name, kind), kind));
  }

  return (
    <AppDialog title="Add agent" onClose={onClose}>
      <form className="form" onSubmit={onSubmit}>
        <SelectField label="Kind of agent" value={kind} options={KINDS} onChange={setKind} />
        <Field
          id="agent-name"
          label="Name"
          hint="Lowercase letters, digits and hyphens. Other agents see it, and it cannot change."
        >
          <InputText
            id="agent-name"
            required
            pattern="[a-z0-9][a-z0-9\-]{0,31}"
            autoCapitalize="none"
            autoComplete="off"
            data-autofocus
            value={name}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setName(event.currentTarget.value)}
          />
        </Field>
        <ErrorNotice message={error} />
        <div className="form__actions">
          <Button type="button" variant="text" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            Add agent
          </Button>
        </div>
      </form>
    </AppDialog>
  );
}
