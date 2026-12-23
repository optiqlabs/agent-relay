import { Button } from '@primereact/ui/button';
import { useState } from 'react';
import { AGENT_KIND_LABELS } from '../constants/agent-kinds';
import { AgentDialog } from '../enums/agent-dialog.enum';
import type { AgentItemProps } from '../interfaces/agent-item-props.interface';
import { replaceKey, revokeAgent } from '../services/agents.service';
import { shortTime } from '../utils/time.util';
import { AgentLogo } from './agent-logo';
import { AgentSetup } from './agent-setup';
import { ConfirmDialog } from './confirm-dialog';
import { EditAgentDialog } from './edit-agent-dialog';
import { WebhookDialog } from './webhook-dialog';
import './agent-item.css';

export function AgentItem({ agent, newKey, onChanged }: AgentItemProps) {
  const { id, name, about, kind, groups, wake, lastSeenAt, revoked } = agent;
  const [key, setKey] = useState(newKey);
  const [dialog, setDialog] = useState(newKey ? AgentDialog.Setup : undefined);
  const close = () => {
    setDialog(undefined);
    setKey(undefined);
  };

  async function makeKey() {
    setKey((await replaceKey(id)).key);
    setDialog(AgentDialog.Setup);
    await onChanged();
  }

  async function revoke() {
    await revokeAgent(id);
    close();
    await onChanged();
  }

  const actions = [
    { label: 'Set up', opens: AgentDialog.Setup },
    { label: 'Webhook', opens: AgentDialog.Webhook },
    { label: 'Edit', opens: AgentDialog.Edit },
    { label: 'Replace key', opens: AgentDialog.Key },
    { label: 'Revoke', opens: AgentDialog.Revoke },
  ];

  return (
    <li className="agent" data-revoked={revoked}>
      <span className="agent__logo">
        <AgentLogo kind={kind} />
      </span>
      <div className="agent__text">
        <h2 className="agent__name">{name}</h2>
        {about && <p>{about}</p>}
        <p className="quiet">
          {AGENT_KIND_LABELS[kind]}, {groups.length > 0 ? `in ${groups.join(', ')}` : 'in no group'}
        </p>
        <p className="agent__state">
          {revoked ? (
            <strong>Revoked</strong>
          ) : (
            <>
              {wake?.last && !wake.last.ok ? (
                <strong>Last wake-up failed: {wake.last.text}</strong>
              ) : (
                <span>{wake ? 'Webhook set' : 'No webhook yet, so it cannot be woken'}</span>
              )}
              <span className="quiet">
                {lastSeenAt ? `Last call ${shortTime(lastSeenAt)}` : 'Has not called yet'}
              </span>
            </>
          )}
        </p>
      </div>
      <div className="agent__actions">
        {revoked ? (
          <Button size="small" variant="outlined" onClick={() => setDialog(AgentDialog.Key)}>
            Restore with a new key
          </Button>
        ) : (
          actions.map(({ label, opens }) => (
            <Button
              key={opens}
              size="small"
              variant={opens === AgentDialog.Setup ? 'outlined' : 'text'}
              aria-label={`${label}: ${name}`}
              onClick={() => setDialog(opens)}
            >
              {label}
            </Button>
          ))
        )}
      </div>
      {dialog === AgentDialog.Setup && (
        <AgentSetup agent={agent} agentKey={key} onChanged={onChanged} onClose={close} />
      )}
      {dialog === AgentDialog.Webhook && (
        <WebhookDialog agent={agent} onChanged={onChanged} onClose={close} />
      )}
      {dialog === AgentDialog.Edit && (
        <EditAgentDialog agent={agent} onSaved={onChanged} onClose={close} />
      )}
      {dialog === AgentDialog.Key && (
        <ConfirmDialog
          title={`Make a new key for ${name}?`}
          text="The old key stops working at once. You then paste the new one into the agent’s app."
          action="Make new key"
          onConfirm={makeKey}
          onClose={close}
        />
      )}
      {dialog === AgentDialog.Revoke && (
        <ConfirmDialog
          title={`Revoke ${name}?`}
          text="Its key stops working at once, and its webhook is deleted. Its messages stay."
          action={`Revoke ${name}`}
          onConfirm={revoke}
          onClose={close}
        />
      )}
    </li>
  );
}
