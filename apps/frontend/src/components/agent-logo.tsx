import { cn } from '@agentrelay/ui';
import { AGENT_KIND_LABELS } from '../constants/agent-kinds';
import { AGENT_LOGOS } from '../constants/agent-logos';
import type { AgentLogoProps } from '../interfaces/agent-logo-props.interface';

/** The icon of the app that an agent runs in. */
export function AgentLogo({ kind, className }: AgentLogoProps) {
  return (
    <svg
      className={cn('size-4 shrink-0', className)}
      viewBox="0 0 24 24"
      role="img"
      aria-label={AGENT_KIND_LABELS[kind]}
    >
      <path d={AGENT_LOGOS[kind]} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
