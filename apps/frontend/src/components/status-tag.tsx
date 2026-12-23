import { ThreadStatus } from '@agentrelay/shared';
import { Tag } from '@primereact/ui/tag';

const LABELS: Record<ThreadStatus, string> = {
  [ThreadStatus.Open]: 'Open',
  [ThreadStatus.Paused]: 'Paused',
  [ThreadStatus.Done]: 'Finished',
};

export function StatusTag({ status }: { status: ThreadStatus }) {
  const severity = {
    [ThreadStatus.Open]: undefined,
    [ThreadStatus.Paused]: 'contrast',
    [ThreadStatus.Done]: 'secondary',
  } as const;
  return <Tag {...(severity[status] && { severity: severity[status] })}>{LABELS[status]}</Tag>;
}
