import type { AgentKind } from '@agentrelay/shared';
import { AGENT_KIND_LABELS } from '../constants/agent-kinds';
import { AGENT_LOGOS } from '../constants/agent-logos';
import './agent-logo.css';

/** The logo of the app that an agent runs in. */
export function AgentLogo({ kind }: { kind: AgentKind }) {
  return (
    <svg className="agent-logo" viewBox="0 0 24 24" role="img" aria-label={AGENT_KIND_LABELS[kind]}>
      <path d={AGENT_LOGOS[kind]} fillRule="evenodd" />
    </svg>
  );
}
