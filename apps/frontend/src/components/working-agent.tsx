import type { Serialized, ThreadClaim } from '@agentrelay/shared';
import { m } from 'motion/react';
import { useAgents } from '../hooks/use-agents';
import { shortTime } from '../utils/time.util';
import { AgentLogo } from './agent-logo';

/** The end of the conversation while an agent works on its answer. */
export function WorkingAgent({ claim }: { claim: Serialized<ThreadClaim> }) {
  const { nameOf, kindOf } = useAgents();
  const kind = kindOf(claim.agentId);
  return (
    <m.li
      className="message message--working"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
    >
      <span className="message__sender">{kind && <AgentLogo kind={kind} />}</span>
      <p className="message__head">
        <strong>{nameOf(claim.agentId)}</strong>
        <span className="quiet">is working, until {shortTime(claim.until)} at the latest</span>
      </p>
    </m.li>
  );
}
