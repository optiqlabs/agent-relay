import { AgentKind } from '@agentrelay/shared';
import { Button, DialogFooter } from '@agentrelay/ui';
import { useState, type SyntheticEvent } from 'react';
import { useAction } from '../hooks/use-action';
import type { AddAgentDialogProps } from '../interfaces/add-agent-dialog-props.interface';
import { addAgent } from '../services/agents.service';
import { EMPTY_AGENT_DRAFT, fromAgentDraft } from '../utils/agent-draft.util';
import { AgentFields } from './agent-fields';
import { AppDialog } from './app-dialog';
import { ErrorNotice } from './error-notice';
import { KindPicker } from './kind-picker';

export function AddAgentDialog({ onAdded, onClose }: AddAgentDialogProps) {
  const [kind, setKind] = useState(AgentKind.Claude);
  const [draft, setDraft] = useState(EMPTY_AGENT_DRAFT);
  const { busy, error, run } = useAction();

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    void run(async () => onAdded(await addAgent(kind, fromAgentDraft(draft))));
  }

  return (
    <AppDialog title="Add agent" onClose={onClose}>
      <form className="form" onSubmit={onSubmit}>
        <p className="quiet">
          Add one agent for each Claude Project, Grok Bot or Muse, so that their work stays apart.
        </p>
        <KindPicker value={kind} onChange={setKind} />
        <AgentFields draft={draft} onChange={setDraft} />
        <ErrorNotice message={error} />
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            Add agent
          </Button>
        </DialogFooter>
      </form>
    </AppDialog>
  );
}
