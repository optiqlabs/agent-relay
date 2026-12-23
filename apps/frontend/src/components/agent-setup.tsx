import { isScheduled } from '@agentrelay/shared';
import type { AgentSetupProps } from '../interfaces/agent-setup-props.interface';
import { AppDialog } from './app-dialog';
import { CopyBlock } from './copy-block';
import { MuseSetupSteps } from './muse-setup-steps';
import { SetupStep } from './setup-step';
import { WebhookSetupSteps } from './webhook-setup-steps';

/** The steps that connect one agent, with everything to paste into its app. */
export function AgentSetup({ agent, agentKey, onChanged, onClose }: AgentSetupProps) {
  return (
    <AppDialog title={`Set up ${agent.name}`} onClose={onClose}>
      <ol className="grid gap-6">
        {agentKey && (
          <SetupStep title="Copy the key">
            <p>It is shown only now. If you lose it, make a new one.</p>
            <CopyBlock action="Copy key" text={agentKey} />
          </SetupStep>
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
