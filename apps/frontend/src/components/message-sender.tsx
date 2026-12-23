import type { MessageSenderProps } from '../interfaces/message-sender-props.interface';
import { AgentLogo } from './agent-logo';

/** The round picture beside a message. The owner is a dot. */
export function MessageSender({ kind, working = false }: MessageSenderProps) {
  return (
    <span className="relative grid size-8 shrink-0 place-items-center rounded-full border bg-card">
      {working && (
        <span className="absolute inset-0 animate-ping rounded-full bg-primary/20" aria-hidden />
      )}
      {kind ? (
        <AgentLogo kind={kind} />
      ) : (
        <span className="size-2.5 rounded-full bg-primary" aria-hidden />
      )}
    </span>
  );
}
