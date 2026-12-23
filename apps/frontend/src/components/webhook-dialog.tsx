import type { WebhookDialogProps } from '../interfaces/webhook-dialog-props.interface';
import { AppDialog } from './app-dialog';
import { WakeForm } from './wake-form';
import { WakeStatus } from './wake-status';

/** The place to look after an agent's webhook once it is set up. */
export function WebhookDialog({ agent, onChanged, onClose }: WebhookDialogProps) {
  return (
    <AppDialog title={`Webhook of ${agent.name}`} onClose={onClose}>
      <div className="form">
        <p>agentrelay calls this address when the agent has work. It sends no message text.</p>
        <WakeForm agent={agent} onSaved={onChanged} />
        {agent.wake && <WakeStatus agent={agent} onChanged={onChanged} />}
      </div>
    </AppDialog>
  );
}
