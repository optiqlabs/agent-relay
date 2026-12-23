import { isScheduled } from '@agentrelay/shared';
import { Button } from '@primereact/ui/button';
import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';
import { AgentDialog } from '../enums/agent-dialog.enum';
import type { AgentItemProps } from '../interfaces/agent-item-props.interface';
import { deleteAgent, replaceKey, revokeAgent } from '../services/agents.service';
import { agentState, needsAttention } from '../utils/agent-state.util';
import { shortTime } from '../utils/time.util';
import { AgentLogo } from './agent-logo';
import { AgentMenu } from './agent-menu';
import { AgentSetup } from './agent-setup';
import { ConfirmDialog } from './confirm-dialog';
import { EditAgentDialog } from './edit-agent-dialog';
import { WebhookDialog } from './webhook-dialog';
import './agent-item.css';

export function AgentItem({ agent, newKey, onChanged }: AgentItemProps) {
  const { id, name, about, kind, groups, lastSeenAt, revoked } = agent;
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

  async function remove() {
    await deleteAgent(id);
    close();
    await onChanged();
  }

  const actions = [
    ...(isScheduled(kind) ? [] : [{ label: 'Webhook', opens: AgentDialog.Webhook }]),
    { label: 'Edit', opens: AgentDialog.Edit },
    { label: 'Replace key', opens: AgentDialog.Key },
    { label: 'Revoke', opens: AgentDialog.Revoke },
  ];
  const deletion = { label: 'Delete', opens: AgentDialog.Delete };

  return (
    <m.li
      className="agent"
      data-revoked={revoked}
      layout="position"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, x: -12 }}
    >
      <span className="agent__logo">
        <AgentLogo kind={kind} />
      </span>
      <div className="agent__text">
        <h2 className="agent__name">{name}</h2>
        {about && <p>{about}</p>}
        <p className="agent__state quiet">
          <span className={needsAttention(agent) ? 'agent__problem' : undefined}>
            {agentState(agent)}
          </span>
          {!revoked && (
            <span>{lastSeenAt ? `Last call ${shortTime(lastSeenAt)}` : 'Has not called yet'}</span>
          )}
          {groups.length > 0 && <span>In {groups.join(', ')}</span>}
        </p>
      </div>
      <div className="agent__actions">
        <Button
          size="small"
          variant="outlined"
          severity="secondary"
          aria-label={`${revoked ? 'Restore' : 'Set up'} ${name}`}
          onClick={() => setDialog(revoked ? AgentDialog.Key : AgentDialog.Setup)}
        >
          {revoked ? 'Restore' : 'Set up'}
        </Button>
        <AgentMenu
          name={name}
          items={revoked ? [deletion] : [...actions, deletion]}
          onPick={setDialog}
        />
      </div>
      <AnimatePresence>
        {dialog === AgentDialog.Setup && (
          <AgentSetup
            key="setup"
            agent={agent}
            agentKey={key}
            onChanged={onChanged}
            onClose={close}
          />
        )}
        {dialog === AgentDialog.Webhook && (
          <WebhookDialog key="webhook" agent={agent} onChanged={onChanged} onClose={close} />
        )}
        {dialog === AgentDialog.Edit && (
          <EditAgentDialog key="edit" agent={agent} onSaved={onChanged} onClose={close} />
        )}
        {dialog === AgentDialog.Key && (
          <ConfirmDialog
            key="key"
            title={`Make a new key for ${name}?`}
            text="The old key stops working at once. You then paste the new one into the agent’s app."
            action="Make new key"
            onConfirm={makeKey}
            onClose={close}
          />
        )}
        {dialog === AgentDialog.Revoke && (
          <ConfirmDialog
            key="revoke"
            title={`Revoke ${name}?`}
            text="Its key stops working at once, and its webhook is removed. You can restore it later with a new key."
            action={`Revoke ${name}`}
            onConfirm={revoke}
            onClose={close}
          />
        )}
        {dialog === AgentDialog.Delete && (
          <ConfirmDialog
            key="delete"
            title={`Delete ${name}?`}
            text="Its key stops working, its webhook and reservations are removed, and it leaves every thread. Requests that wait for your decision are declined. Its messages and files stay. You cannot undo this."
            action="Delete agent"
            onConfirm={remove}
            onClose={close}
          />
        )}
      </AnimatePresence>
    </m.li>
  );
}
