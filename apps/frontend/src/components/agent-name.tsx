import { useAgents } from '../hooks/use-agents';
import { AgentLogo } from './agent-logo';
import './agent-name.css';

/** An agent's logo and the name the owner gave it. */
export function AgentName({ id }: { id: string }) {
  const { agents, nameOf } = useAgents();
  const kind = agents?.find((agent) => agent.id === id)?.kind;
  return (
    <span className="agent-name">
      {kind && <AgentLogo kind={kind} />}
      <span>{nameOf(id)}</span>
    </span>
  );
}
