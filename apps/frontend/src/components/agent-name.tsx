import { useAgents } from '../hooks/use-agents';
import { AgentLogo } from './agent-logo';
import './agent-name.css';

/** An agent's icon and the name the owner gave it. */
export function AgentName({ id }: { id: string }) {
  const { kindOf, nameOf } = useAgents();
  const kind = kindOf(id);
  return (
    <span className="agent-name">
      {kind && <AgentLogo kind={kind} />}
      <span>{nameOf(id)}</span>
    </span>
  );
}
