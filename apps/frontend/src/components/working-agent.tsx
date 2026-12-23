import type { Serialized, ThreadClaim } from '@agentrelay/shared';
import { m } from 'motion/react';
import { useAgents } from '../hooks/use-agents';
import { shortTime } from '../utils/time.util';
import { MessageSender } from './message-sender';

/** The end of the conversation while an agent works on its answer. */
export function WorkingAgent({ claim }: { claim: Serialized<ThreadClaim> }) {
  const { nameOf, kindOf } = useAgents();
  return (
    <m.li
      className="flex items-center gap-3 pb-2"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
    >
      <MessageSender kind={kindOf(claim.agentId)} working />
      <p>
        <strong className="font-semibold">{nameOf(claim.agentId)}</strong>{' '}
        <span className="quiet">is working, until {shortTime(claim.until)} at the latest</span>
      </p>
    </m.li>
  );
}
