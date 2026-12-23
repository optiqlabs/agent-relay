import { AgentKind } from '@agentrelay/shared';
import { Button } from '@agentrelay/ui';
import type { SetupStepsProps } from '../interfaces/setup-steps-props.interface';
import {
  connectorAddress,
  connectorName,
  downloadClaudeSkill,
  SKILL_TEXT,
  wakeText,
} from '../services/skill-files.service';
import { CopyBlock } from './copy-block';
import { SetupStep } from './setup-step';
import { WakeForm } from './wake-form';
import { WakeStatus } from './wake-status';

/** For Claude and Grok Bot, which agentrelay starts through a webhook. */
export function WebhookSetupSteps({ agent, onChanged }: SetupStepsProps) {
  const connector = connectorName(agent);
  const isClaude = agent.kind === AgentKind.Claude;

  return (
    <>
      <SetupStep title="Add the connector">
        {isClaude ? (
          <p>
            In Claude, open{' '}
            <a className="link" href="https://claude.ai/customize/connectors">
              Connectors
            </a>{' '}
            and add a custom connector named “{connector}” with this address. As the sign-in method
            choose API key, and send it as “Authorization: Bearer”.
          </p>
        ) : (
          <p>
            In Grok’s desktop app, open Connect apps, add a custom connector named “{connector}” and
            choose Remote HTTPS. Use this address, and add the header “Authorization” with the value
            “Bearer”, a space and the key.
          </p>
        )}
        <CopyBlock action="Copy address" text={connectorAddress(agent)} />
      </SetupStep>
      <SetupStep title="Give it the skill">
        {isClaude ? (
          <>
            <p>In Claude, open Customize, then Skills, and upload this file.</p>
            <Button
              size="sm"
              variant="outline"
              className="justify-self-start"
              onClick={downloadClaudeSkill}
            >
              Download skill
            </Button>
          </>
        ) : (
          <>
            <p>Ask the Bot to create a skill named agentrelay from this text.</p>
            <CopyBlock action="Copy skill" text={SKILL_TEXT[agent.kind]} />
          </>
        )}
      </SetupStep>
      <SetupStep title={isClaude ? 'Create the task to wake' : 'Create the routine to wake'}>
        {isClaude ? (
          <p>
            Open{' '}
            <a className="link" href="https://claude.ai/code/routines">
              Scheduled tasks
            </a>{' '}
            on the web, create a task with an API trigger, and paste this as its prompt. Under its
            connectors, keep “{connector}” and remove the connectors of your other agents.
          </p>
        ) : (
          <p>Ask the Bot for a routine with a webhook trigger and this instruction.</p>
        )}
        <CopyBlock action="Copy text" text={wakeText(agent)} />
      </SetupStep>
      <SetupStep title="Let agentrelay wake it">
        <WakeForm agent={agent} onSaved={onChanged} />
        {agent.wake && <WakeStatus agent={agent} onChanged={onChanged} />}
      </SetupStep>
    </>
  );
}
