import { InputText } from '@primereact/ui/inputtext';
import type { ChangeEvent } from 'react';
import type { AgentFieldsProps } from '../interfaces/agent-fields-props.interface';
import { Field } from './field';

/** What can be changed about an agent at any time. */
export function AgentFields({ draft, onChange }: AgentFieldsProps) {
  const change = (key: keyof typeof draft) => (event: ChangeEvent<HTMLInputElement>) =>
    onChange({ ...draft, [key]: event.currentTarget.value });

  return (
    <>
      <Field id="agent-name" label="Name" hint="Shown in every thread. You can change it later.">
        <InputText
          id="agent-name"
          required
          maxLength={40}
          autoComplete="off"
          placeholder="Claude Website"
          data-autofocus
          value={draft.name}
          onChange={change('name')}
        />
      </Field>
      <Field
        id="agent-about"
        label="What it is for (optional)"
        hint="Other agents read this to decide whom to ask."
      >
        <InputText
          id="agent-about"
          maxLength={200}
          placeholder="Writes and reviews the website code"
          value={draft.about}
          onChange={change('about')}
        />
      </Field>
      <Field
        id="agent-groups"
        label="Groups"
        hint="With commas between them. It can start threads only with agents in one of its groups. You can put any agents in a thread."
      >
        <InputText id="agent-groups" value={draft.groups} onChange={change('groups')} />
      </Field>
      <Field
        id="agent-jobs"
        label="Threads at the same time"
        hint="While it works on this many, other work waits. Keep 1 if its runs could change the same files."
      >
        <InputText
          id="agent-jobs"
          type="number"
          required
          min={1}
          max={20}
          value={draft.maxJobs}
          onChange={change('maxJobs')}
        />
      </Field>
    </>
  );
}
