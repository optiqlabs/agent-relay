import { AgentKind } from '@agentrelay/shared';
import { Button } from '@primereact/ui/button';
import type { AgentSetupProps } from '../interfaces/agent-setup-props.interface';
import {
  downloadClaudeSkill,
  SKILL_TEXT,
  connectorName,
  wakeText,
} from '../services/skill-files.service';
import { AppDialog } from './app-dialog';
import { CopyBlock } from './copy-block';
import { WakeForm } from './wake-form';
import { WakeStatus } from './wake-status';
import './agent-setup.css';

/** The steps that connect one agent, with everything to paste into its app. */
export function AgentSetup({ agent, agentKey, onChanged, onClose }: AgentSetupProps) {
  const { id, name, kind } = agent;
  const connector = connectorName(agent);
  const isClaude = kind === AgentKind.Claude;

  return (
    <AppDialog title={`Set up ${name}`} onClose={onClose}>
      <ol className="setup">
        {agentKey && (
          <li>
            <h3>Copy the key</h3>
            <p>It is shown only now. If you lose it, make a new one.</p>
            <CopyBlock action="Copy key" text={agentKey} />
          </li>
        )}
        <li>
          <h3>Add the connector</h3>
          {isClaude ? (
            <p>
              In Claude, open <a href="https://claude.ai/customize/connectors">Connectors</a> and
              add a custom connector named “{connector}” with this address. As the sign-in method
              choose API key, and send it as “Authorization: Bearer”.
            </p>
          ) : (
            <p>
              In Grok’s desktop app, open Connect apps, add a custom connector named “{connector}”
              and choose Remote HTTPS. Use this address, and add the header “Authorization” with the
              value “Bearer”, a space and the key.
            </p>
          )}
          <CopyBlock action="Copy address" text={`${window.location.origin}/mcp/${id}`} />
        </li>
        <li>
          <h3>Give it the skill</h3>
          {isClaude ? (
            <>
              <p>In Claude, open Customize, then Skills, and upload this file.</p>
              <Button size="small" variant="outlined" onClick={downloadClaudeSkill}>
                Download skill
              </Button>
            </>
          ) : (
            <>
              <p>Ask the Bot to create a skill named agentrelay from this text.</p>
              <CopyBlock action="Copy skill" text={SKILL_TEXT[kind]} />
            </>
          )}
        </li>
        <li>
          <h3>{isClaude ? 'Create the task to wake' : 'Create the routine to wake'}</h3>
          {isClaude ? (
            <p>
              Open <a href="https://claude.ai/code/routines">Scheduled tasks</a> on the web, create
              a task with an API trigger, and paste this as its prompt. Under its connectors, keep “
              {connector}” and remove the connectors of your other agents.
            </p>
          ) : (
            <p>Ask the Bot for a routine with a webhook trigger and this instruction.</p>
          )}
          <CopyBlock action="Copy text" text={wakeText(agent)} />
        </li>
        <li>
          <h3>Let agentrelay wake it</h3>
          <WakeForm agent={agent} onSaved={onChanged} />
          {agent.wake && <WakeStatus agent={agent} onChanged={onChanged} />}
        </li>
      </ol>
    </AppDialog>
  );
}
