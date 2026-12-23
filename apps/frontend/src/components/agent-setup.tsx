import { isScheduled } from '@agentrelay/shared';
import type { AgentSetupProps } from '../interfaces/agent-setup-props.interface';
import { AppDialog } from './app-dialog';
import { CopyBlock } from './copy-block';
import { MuseSetupSteps } from './muse-setup-steps';
import { WebhookSetupSteps } from './webhook-setup-steps';
import './agent-setup.css';

/** The steps that connect one agent, with everything to paste into its app. */
export function AgentSetup({ agent, agentKey, onChanged, onClose }: AgentSetupProps) {
  return (
    <AppDialog title={`Set up ${agent.name}`} onClose={onClose}>
      <ol className="setup">
        {agentKey && (
          <li>
            <h3>Copy the key</h3>
            <p>It is shown only now. If you lose it, make a new one.</p>
            <CopyBlock action="Copy key" text={agentKey} />
          </li>
        )}
        {isScheduled(agent.kind) ? (
          <MuseSetupSteps agent={agent} />
        ) : (
          <WebhookSetupSteps agent={agent} onChanged={onChanged} />
        )}
      </ol>
    </AppDialog>
  );
}
