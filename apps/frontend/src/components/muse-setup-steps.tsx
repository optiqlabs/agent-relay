import type { SetupStepsProps } from '../interfaces/setup-steps-props.interface';
import {
  connectorAddress,
  museConnectorText,
  SKILL_TEXT,
  wakeText,
} from '../services/skill-files.service';
import { fullTime } from '../utils/time.util';
import { CopyBlock } from './copy-block';
import { SetupStep } from './setup-step';

/** For Muse, which cannot be started from outside and is set up in a chat with it. */
export function MuseSetupSteps({ agent }: Pick<SetupStepsProps, 'agent'>) {
  return (
    <>
      <SetupStep title="Add the connector">
        <p>
          Paste this into a chat in the Muse app. Enter the key only when Muse shows its secure
          prompt for it, never in the chat itself.
        </p>
        <CopyBlock action="Copy text" text={museConnectorText(agent, connectorAddress(agent))} />
      </SetupStep>
      <SetupStep title="Give it the skill">
        <p>Paste this into the same chat.</p>
        <CopyBlock action="Copy skill" text={SKILL_TEXT[agent.kind]} />
      </SetupStep>
      <SetupStep title="Create the schedule">
        <p>
          Muse has no webhook, so it looks for work every 15 minutes. You can write another time in
          this text, up to two hours. After that the relay reports it as silent.
        </p>
        <CopyBlock action="Copy text" text={wakeText(agent)} />
      </SetupStep>
      <SetupStep title="Check that it calls">
        <p role="status">
          {agent.lastSeenAt
            ? `It works. The last call came ${fullTime(agent.lastSeenAt)}.`
            : 'No call yet. This line changes within a minute after the first one.'}
        </p>
      </SetupStep>
    </>
  );
}
