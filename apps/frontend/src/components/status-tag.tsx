import { ThreadStatus } from '@agentrelay/shared';
import { Badge } from '@agentrelay/ui';

const BADGES = {
  [ThreadStatus.Open]: { label: 'Open', variant: 'outline' },
  [ThreadStatus.Paused]: { label: 'Paused', variant: 'strong' },
  [ThreadStatus.Done]: { label: 'Finished', variant: 'default' },
} as const;

export function StatusTag({ status }: { status: ThreadStatus }) {
  const { label, variant } = BADGES[status];
  return <Badge variant={variant}>{label}</Badge>;
}
