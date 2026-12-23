import type { ActivityEvent } from '@agentrelay/shared';

export interface ActivityRecord {
  _id: string;
  event: ActivityEvent;
  target: string;
  at: Date;
}
