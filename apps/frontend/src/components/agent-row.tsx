import { isScheduled } from '@agentrelay/shared';
import { Button, cn } from '@agentrelay/ui';
import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { AGENT_KIND_LABELS } from '../constants/agent-kinds';
import { AgentDialog } from '../enums/agent-dialog.enum';
import type { AgentRowProps } from '../interfaces/agent-row-props.interface';
import { deleteAgent, replaceKey, revokeAgent } from '../services/agents.service';
import { agentState, needsAttention } from '../utils/agent-state.util';
import { shortTime } from '../utils/time.util';
import { AgentLogo } from './agent-logo';
import { AgentMenu } from './agent-menu';
import { AgentSetup } from './agent-setup';
import { ButtonsCell } from './buttons-cell';
import { ConfirmDialog } from './confirm-dialog';
import { EditAgentDialog } from './edit-agent-dialog';
import { NameCell } from './name-cell';
import { TableRow } from './table-row';
import { TextCell } from './text-cell';
import { WebhookDialog } from './webhook-dialog';

export function AgentRow({ agent, newKey, onChanged }: AgentRowProps) {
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
    <TableRow>
      <NameCell
        picture={<AgentLogo kind={kind} className={cn('size-5', revoked && 'opacity-35')} />}
        name={name}
        note={about}
      />
      <TextCell>{AGENT_KIND_LABELS[kind]}</TextCell>
      <TextCell>{groups.join(', ')}</TextCell>
      <TextCell>
        <span className={cn(needsAttention(agent) && 'font-semibold')}>{agentState(agent)}</span>
      </TextCell>
      <TextCell quiet>{lastSeenAt ? shortTime(lastSeenAt) : 'No call yet'}</TextCell>
      <ButtonsCell>
        <Button
          size="sm"
          variant="outline"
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
      </ButtonsCell>
    </TableRow>
  );
}
