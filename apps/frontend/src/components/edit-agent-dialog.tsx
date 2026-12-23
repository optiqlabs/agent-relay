import { Button, DialogFooter } from '@agentrelay/ui';
import { useState, type SyntheticEvent } from 'react';
import { useAction } from '../hooks/use-action';
import type { EditAgentDialogProps } from '../interfaces/edit-agent-dialog-props.interface';
import { changeAgent } from '../services/agents.service';
import { fromAgentDraft, toAgentDraft } from '../utils/agent-draft.util';
import { AgentFields } from './agent-fields';
import { AppDialog } from './app-dialog';
import { ErrorNotice } from './error-notice';

export function EditAgentDialog({ agent, onSaved, onClose }: EditAgentDialogProps) {
  const [draft, setDraft] = useState(() => toAgentDraft(agent));
  const { busy, error, run } = useAction();

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    void run(async () => {
      await changeAgent(agent.id, fromAgentDraft(draft));
      await onSaved();
      onClose();
    });
  }

  return (
    <AppDialog title={`Edit ${agent.name}`} onClose={onClose}>
      <form className="form" onSubmit={onSubmit}>
        <AgentFields draft={draft} onChange={setDraft} />
        <p className="quiet">Agents address it as “{agent.id}”. That never changes.</p>
        <ErrorNotice message={error} />
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            Save
          </Button>
        </DialogFooter>
      </form>
    </AppDialog>
  );
}
