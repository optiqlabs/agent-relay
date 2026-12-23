import type { ActivityEvent } from '../enums/activity-event.enum.js';

/** One entry of the log of what the owner did. */
export interface Activity {
  id: string;
  event: ActivityEvent;
  /** The agent, thread or GitHub account it concerns. */
  target: string;
  at: Date;
}
