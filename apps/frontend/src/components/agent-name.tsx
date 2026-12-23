import { useAgents } from '../hooks/use-agents';
import { AgentLogo } from './agent-logo';

/** An agent's icon and the name the owner gave it. */
export function AgentName({ id }: { id: string }) {
  const { kindOf, nameOf } = useAgents();
  const kind = kindOf(id);
  return (
    <span className="flex min-w-0 items-center gap-1.5 [overflow-wrap:anywhere]">
      {kind && <AgentLogo kind={kind} />}
      <span>{nameOf(id)}</span>
    </span>
  );
}
