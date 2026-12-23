import { Button } from '@primereact/ui/button';
import { useState } from 'react';
import { AGENT_KIND_LABELS } from '../constants/agent-kinds';
import type { AgentItemProps } from '../interfaces/agent-item-props.interface';
import { replaceKey, revokeAgent } from '../services/agents.service';
import { ConfirmDialog } from './confirm-dialog';

export function AgentItem({ agent, onSetup, onChanged }: AgentItemProps) {
  const { id, kind, canBeWoken, revoked } = agent;
  const [confirming, setConfirming] = useState<'key' | 'revoke'>();
  const close = () => setConfirming(undefined);

  async function newKey() {
    const { key } = await replaceKey(id);
    close();
    onSetup(key);
    await onChanged();
  }

  async function revoke() {
    await revokeAgent(id);
    close();
    await onChanged();
  }

  const state = revoked ? 'Revoked' : canBeWoken ? 'Can be woken' : 'Cannot be woken yet';

  return (
    <li className="agent">
      <div>
        <h2 className="agent__name">{id}</h2>
        <p className="quiet">
          {AGENT_KIND_LABELS[kind]}. {state}.
        </p>
      </div>
      <div className="agent__actions">
        {!revoked && (
          <Button size="small" variant="outlined" onClick={() => onSetup()}>
            Set up
          </Button>
        )}
        <Button size="small" variant="outlined" onClick={() => setConfirming('key')}>
          {revoked ? 'Restore with a new key' : 'Replace key'}
        </Button>
        {!revoked && (
          <Button size="small" variant="text" onClick={() => setConfirming('revoke')}>
            Revoke
          </Button>
        )}
      </div>
      {confirming === 'key' && (
        <ConfirmDialog
          title={`Make a new key for ${id}?`}
          text="The old key stops working at once. You then paste the new one into the agent’s app."
          action="Make new key"
          onConfirm={newKey}
          onClose={close}
        />
      )}
      {confirming === 'revoke' && (
        <ConfirmDialog
          title={`Revoke ${id}?`}
          text="Its key stops working at once, and it is not woken again. Its messages stay."
          action={`Revoke ${id}`}
          onConfirm={revoke}
          onClose={close}
        />
      )}
    </li>
  );
}
